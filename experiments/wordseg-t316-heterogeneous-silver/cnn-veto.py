import numpy as np,json,pathlib,hashlib,collections,math
P=pathlib.Path('.')
def shift(a,k):
 z=np.zeros_like(a)
 if k>0:z[:,k:]=a[:,:-k]
 elif k<0:z[:,:k]=a[:,-k:]
 else:return a
 return z
def forward(p,x):
 valid=(x>0)[...,None];a=p['E'][x]*valid
 for l,d in enumerate((1,2,4,8)):
  dw=p[f'D{l}'];h=sum(shift(a,k)*dw[j]for j,k in enumerate((-d,0,d)))
  v=np.maximum(h@p[f'A{l}']+p[f'a{l}'],0)*valid
  a=np.maximum(a+v@p[f'B{l}']+p[f'b{l}'],0)*valid
 return a@p['w']+p['b'][0]
def model(k,s):
 q=np.load(f'../T304-novel-architecture/fit{k}-s{s}-expert-private.npz')
 return {n:q[n].astype('f4')*q[n+'_scale'][0] for n in q.files if not n.endswith('_scale')}
def read(p):
 return [json.loads(l) for l in open(p)]
buckets=collections.defaultdict(list)
for r in read('runs-private.jsonl'):buckets[math.ceil(len(r['x'])/16)*16].append(r)
raw=read('../T311-vistec-train-source/cohort-raw-private.jsonl')
past={r['sourceFamily'] for r in read('../T312-human-long-anchored-silver/review-map-private.jsonl')}
reports=[];eligible=[]
for k in range(3):
 M=np.memmap(f'sparse-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43);loc=np.fromfile(f'location-f{k}-private.u32',dtype='<u4').reshape(-1,2)
 assert len(loc)==len(M)
 z=np.full((2,len(M)),np.nan,np.float32);models=[model(k,s) for s in [6101,7103]]
 for L,runs in buckets.items():
  for at in range(0,len(runs),64):
   rr=runs[at:at+64];x=np.zeros((len(rr),L),np.int16);ix=np.full((len(rr),L),-1,np.int32)
   for i,r in enumerate(rr):
    n=len(r['x']);x[i,:n]=r['x'];ix[i,:n]=r['pos'][k]
   ok=ix>=0
   if not ok.any():continue
   ids=ix[ok];assert np.isnan(z[:,ids]).all()
   for j,m in enumerate(models):z[j,ids]=forward(m,x)[ok]
 assert np.isfinite(z).all()
 keep=np.where(M[:,0]==1,np.all(z>=1.2,axis=0),np.all(z<=-1.2,axis=0))
 cand=np.flatnonzero(keep)
 accepted=np.array(M[cand]);accepted.tofile(f'eligible-f{k}-private.u32');loc[cand].tofile(f'eligible-loc-f{k}-private.u32')
 nc=int((accepted[:,0]==1).sum());nj=len(accepted)-nc
 reports.append(dict(fold=k,sparseCuts=int((M[:,0]==1).sum()),sparseJoins=int((M[:,0]==0).sum()),heteroCuts=nc,heteroJoins=nj))
 eligible.append((accepted,loc[cand]))
out={'folds':reports,'eligibleGate':all(r['heteroCuts']>=500 and r['heteroJoins']>=500 for r in reports)}
open('labeling-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out,flush=True)
if not out['eligibleGate']:raise SystemExit(0)
taken=set(past);outrows=[]
rank=lambda s:hashlib.sha256(s.encode()).hexdigest()
for y in [1,0]:
 for k,(A,loc) in enumerate(eligible):
  ix=np.flatnonzero(A[:,0]==y)
  ii=sorted(ix,key=lambda i:rank(f'T316:{k}:{y}:{loc[i][0]}:{loc[i][1]}'))
  n=0
  for i in ii:
   row,gap=map(int,loc[i]);r=raw[row]
   if r['sourceFamily'] in taken:continue
   taken.add(r['sourceFamily']);outrows.append(dict(id=rank(f'T316blind:{r["id"]}:{gap}:{k}')[:24],text=r['text'],targetUTF16=gap,stratum=y,label=y,fold=k,sourceFamily=r['sourceFamily']));n+=1
   if n==10:break
  assert n==10
outrows.sort(key=lambda r:rank(r['id']))
open('review-map-private.jsonl','w').write(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in outrows))
for b in range(2):
 open(f'raw-b{b}.jsonl','w').write(''.join(json.dumps({k:r[k] for k in ('id','text','targetUTF16')},ensure_ascii=False)+'\n' for r in outrows[b::2]))
print('Frozen',len(outrows),'new blind targets')
