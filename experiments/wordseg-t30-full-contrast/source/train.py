"""Matched from-scratch sparse encoder arms; synthetic/official benchmark never loaded."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,sys,time,collections,re,hashlib,math
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
S=20261231;H=2**20;N=69;EPOCHS=5
cache=Path(sys.argv[1]);P=json.load(open('partition-private.json'))
baseRows=[json.loads(l)for l in open('../t23-refine-data/train.jsonl')]
read=lambda p:[json.loads(l)for l in open(p+'-private.jsonl')]
synTr,synFit,synHeld,replay=map(read,['synthetic-train','synthetic-fit','synthetic-held','replay-train'])
baseN=len(baseRows);offFit=baseN+len(synTr);offHeld=offFit+len(synFit)
assert len(replay)==len(synTr)
rows=baseRows+synTr+synFit+synHeld
def data(name):return np.memmap(cache/(name+'.u32'),dtype='<u4',mode='r').reshape(-1,N+3)
tr=data('train');fit=data('fit');sf=data('synthetic-fit')
assert set(np.unique(tr[:,0])).issubset(P['train'])
assert set(np.unique(fit[:,0])).issubset(P['fit'])
def make_roww(rows,tr):
 src=[r['source'] for r in rows];names=sorted(set(src));sid={k:i for i,k in enumerate(names)}
 source=np.asarray([sid[s]for s in src],np.int32)
 base=np.asarray([r['weight']for r in rows],np.float32)
 review=np.asarray([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in rows])
 mass=np.bincount(source[tr[:,0]],weights=base[tr[:,0]],minlength=len(names));pos=mass>0;mult=np.ones(len(mass));mult[pos]=np.clip((np.median(mass[pos])/mass[pos])**.5,.5,2.5)
 roww=base*mult[source]*np.where(review,1.15,.8)
 roww*=base[tr[:,0]].sum()/roww[tr[:,0]].sum()
 return roww.astype(np.float32)
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
def u16(s):return len(s.encode('utf-16-le'))//2
def gold_by_row(name,ids,rows):
 targets=collections.defaultdict(set)
 fold={'fit':0,'held':1}.get(name)
 if fold is not None:
  for g in P['groups']:
   if g['fold']==fold:
    for i in g['goldRows']:targets[i].add(g['target'])
 out={}
 for i in ids:
  r=rows[i];txt=r['text'];g=set();focal=set();seen=set();loc=0
  runs=[(u16(txt[:m.start()]),u16(txt[:m.end()]))for m in thai.finditer(txt)]
  for w in r['tokens']:
   b=loc+u16(w)
   if any(a<=loc<b<=c for a,c in runs):
    g.add((loc,b))
    if w in targets[i]:focal.add((loc,b))
    elif len(w)>=3:seen.add((loc,b))
   loc=b
  out[i]=(runs,g,focal,seen,r['source'])
 return out
external=[json.loads(l)for l in open('../t18-repair-data/dev.jsonl')]
fitgold=gold_by_row('external',P['fit'],external)
def scores(d,q,scale,bias,nfeat):
 z=np.empty(len(d),np.float32)
 for j in range(0,len(d),32768):z[j:j+32768]=q[d[j:j+32768,3:3+nfeat]].sum(1,dtype=np.int32)*scale+bias
 return z
def evalscores(d,z,gold,threshold):
 cuts=collections.defaultdict(set)
 for i,t in d[z>threshold,:2]:cuts[int(i)].add(int(t))
 a=b=c=tp=tn=sp=sn=0;extra=missing=0;exact=0;src=collections.defaultdict(lambda:[0,0,0])
 for i,(runs,g,focal,seen,s) in gold.items():
  pred=set()
  for lo,hi in runs:
   cc=[lo]+sorted(t for t in cuts[i]if lo<t<hi)+[hi];pred.update(zip(cc,cc[1:]))
  n=len(g&pred);a+=n;b+=len(pred);c+=len(g);tp+=len(focal&pred);tn+=len(focal);sp+=len(seen&pred);sn+=len(seen)
  exact+=g==pred
  gp={v for _,v in g};pp={v for _,v in pred};extra+=len(pp-gp);missing+=len(gp-pp)
  A=src[s];A[0]+=n;A[1]+=len(pred);A[2]+=len(g)
 micro=2*a/(b+c);macro=np.mean([2*x/(y+z)for x,y,z in src.values()if y+z]);focalrec=tp/max(1,tn)
 # Fixed objective balances general segmentation and focal family (70/30).
 return {'objective':float(.7*micro+.3*focalrec),'wordF1':micro,'sourceMacro':float(macro),'matched':a,'predicted':b,'gold':c,'focalMatched':tp,'focalGold':tn,'focalRecall':focalrec,'nonfocalMatched':sp,'nonfocalGold':sn,'nonfocalRecall':sp/max(sn,1),'exactRows':exact,'rows':len(gold),'extra':extra,'missing':missing,'threshold':float(threshold)}
def syn_metrics(d,z,rows,offset,threshold):
 cuts=collections.defaultdict(set)
 for i,t in d[z>threshold,:2]:cuts[int(i)].add(int(t))
 groups=collections.defaultdict(lambda:[0,0])
 for j,r in enumerate(rows):
  c=cuts[j+offset]|{0,len(r['text'])}
  a,b=r['a'],r['b']
  if r['kind']=='positive':
   yes=a in c and b in c and not any(a<k<b for k in c)
  else:yes=b in c
  groups[r['kind']][0]+=yes;groups[r['kind']][1]+=1
  groups[r['type']][0]+=yes;groups[r['type']][1]+=1
 return {g:{'correct':v[0],'total':v[1],'rate':v[0]/max(1,v[1])}for g,v in groups.items()}
def combined(m,sm):
 return .80*(.5*m['wordF1']+.5*m['sourceMacro'])+.10*sm['positive']['rate']+.10*sm['negative']['rate']
def quant(clf):
 co=clf.coef_.astype(np.float32).ravel();scale=max(1e-8,float(np.quantile(abs(co),.99995))/127)
 q=np.clip(np.rint(co/scale),-127,127).astype(np.int8)
 return q,scale,float(clf.intercept_[0])
local=np.asarray([j for j in range(41)if j not in {0,6}])
arms=[('replay69',69,0.),('contrast69',69,0.),('contrastmask69',69,.4)]
R=[]
for name,nfeat,drop in arms:
 tr=data('train-replay' if name=='replay69' else 'train-contrast')
 rows=baseRows+(replay if name=='replay69' else synTr)+synFit+synHeld
 assert len(tr)>1200000
 roww=make_roww(rows,tr)
 clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
 rng=np.random.default_rng(S);best=None
 for ep in range(EPOCHS):
  now=time.time();order=rng.permutation(len(tr));mask_rng=np.random.default_rng(S+ep+890)
  rowmask=mask_rng.random(len(rows))<drop
  rowmask[:baseN]=False # Never mask natural corpus in this contrast arm.
  for k in range(0,len(order),32768):
   m=tr[order[k:k+32768]];inds=np.ascontiguousarray(m[:,3:3+nfeat],np.int32);v=np.ones(inds.shape,np.float32)
   if drop:
    a=np.flatnonzero(rowmask[m[:,0]]);v[np.ix_(a,local)]=0
   X=csr_matrix((v.ravel(),inds.ravel(),np.arange(0,inds.size+1,nfeat,dtype=np.int32)),shape=(len(m),H))
   clf.partial_fit(X,m[:,2].astype(np.uint8),classes=[0,1],sample_weight=roww[m[:,0]])
  q,scale,bias=quant(clf);z=scores(fit,q,scale,bias,nfeat);sz=scores(sf,q,scale,bias,nfeat)
  candidates=[]
  for th in np.arange(-1.25,1.26,.25):
   f=evalscores(fit,z,fitgold,th);sm=syn_metrics(sf,sz,synFit,offFit,th)
   candidates.append((combined(f,sm),f,sm))
  value,f,sm=max(candidates,key=lambda x:(x[0],x[1]['wordF1']))
  rec={'arm':name,'features':nfeat,'dropProbabilitySyntheticOnly':drop,'epoch':ep+1,'scale':scale,'bias':bias,**f,'selectionObjective':value,'syntheticFit':sm}
  print(json.dumps(rec),'elapsed',round(time.time()-now,2),flush=True)
  if best is None or value>best['selectionObjective']:
   best=rec;q.tofile(name+'.bin');Path(name+'.json').write_text(json.dumps(best,indent=2))
 R.append(best)
Path('fit-selection.json').write_text(json.dumps({'arms':R,'winner':max(R,key=lambda x:x['selectionObjective']),'criterion':'0.80*(0.5 independent Thai word micro F1 + 0.5 independent source macro F1) + 0.10 synthetic positive span recall + 0.10 negative-boundary recall; both held partitions excluded','epochs':EPOCHS,'seed':S,'trainingPositions':len(tr),'fitRows':len(fitgold)},indent=2))
print('FROZEN',json.dumps(R),flush=True)
# Only after freezing every arm evaluate held.
held=data('held');sh=data('synthetic-held');heldgold=gold_by_row('external',P['held'],external)
assert set(np.unique(held[:,0])).issubset(P['held'])
out=[]
for r in R:
 q=np.fromfile(r['arm']+'.bin',np.int8);zz=scores(held,q,r['scale'],r['bias'],r['features']);metrics=evalscores(held,zz,heldgold,r['threshold'])
 zzs=scores(sh,q,r['scale'],r['bias'],r['features']);sm=syn_metrics(sh,zzs,synHeld,offHeld,r['threshold']);out.append({'arm':r['arm'],'held':metrics,'syntheticHeld':sm,'sha256':hashlib.sha256(q.tobytes()).hexdigest()})
Path('held-aggregate.json').write_text(json.dumps(out,indent=2));print('HELD',json.dumps(out),flush=True)
