"""Fixed matched-replay/contrast pilot. Natural fit only; no official benchmark data."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,sys,time,collections,re,hashlib
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
S=20261240;H=2**20;N=81;EPOCHS=5;REPEAT=64
cache=Path(sys.argv[1]);hard=[json.loads(l)for l in open('../t23-refine-data/train.jsonl')];natural=[json.loads(l)for l in open('../t18-repair-data/dev.jsonl')]
focal=json.load(open(cache/'focal-private.json'));selected=focal['selected']
assert len(selected)>0
def data(name):return np.memmap(cache/(name+'.u32'),dtype='<u4',mode='r').reshape(-1,N+3)
tr=data('hard');dev=data('natural')
fitids=[i for i,r in enumerate(natural)if int(r['textSha256'][:2],16)%2==0];heldids=[i for i,r in enumerate(natural)if i not in fitids]
fit=dev[np.isin(dev[:,0],fitids)]
src=[r['source']for r in hard];names=sorted(set(src));sid={k:i for i,k in enumerate(names)};source=np.asarray([sid[s]for s in src],np.int32)
base=np.asarray([r['weight']for r in hard],np.float32);review=np.asarray([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in hard])
mass=np.bincount(source[tr[:,0]],weights=base[tr[:,0]],minlength=len(names));pos=mass>0;mult=np.ones(len(mass));mult[pos]=np.clip((np.median(mass[pos])/mass[pos])**.5,.5,2.5)
roww=base*mult[source]*np.where(review,1.15,.8);roww*=base[tr[:,0]].sum()/roww[tr[:,0]].sum();roww=roww.astype(np.float32)
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
def u16(s):return len(s.encode('utf-16-le'))//2
def gold(ids):
 out={}
 for i in ids:
  r=natural[i];txt=r['text'];g=set();a=0;runs=[(u16(txt[:m.start()]),u16(txt[:m.end()]))for m in thai.finditer(txt)]
  for w in r['tokens']:
   b=a+u16(w)
   if any(x<=a<b<=y for x,y in runs):g.add((a,b))
   a=b
  out[i]=(runs,g,r['source'])
 return out
fitgold=gold(fitids)
def score(d,q,scale,bias):
 z=np.empty(len(d),np.float32)
 for j in range(0,len(d),32768):z[j:j+32768]=q[d[j:j+32768,3:3+N]].sum(1,dtype=np.int32)*scale+bias
 return z
def ev(d,z,refs,th):
 cuts=collections.defaultdict(set)
 for i,t in d[z>th,:2]:cuts[int(i)].add(int(t))
 counts=collections.defaultdict(lambda:[0,0,0]);a=b=c=0
 for i,(runs,g,s) in refs.items():
  pred=set()
  for lo,hi in runs:
   cc=[lo]+sorted(t for t in cuts[i]if lo<t<hi)+[hi];pred.update(zip(cc,cc[1:]))
  m=len(g&pred);a+=m;b+=len(pred);c+=len(g);x=counts[s];x[0]+=m;x[1]+=len(pred);x[2]+=len(g)
 return{'micro':2*a/(b+c),'sourceMacro':float(np.mean([2*a/(b+c)for a,b,c in counts.values()if b+c])),'matched':a,'predicted':b,'gold':c,'threshold':float(th),'rows':len(refs)}
def quant(clf):
 co=clf.coef_.astype(np.float32).ravel();scale=max(1e-8,float(np.quantile(abs(co),.99995))/127);return np.clip(np.rint(co/scale),-127,127).astype(np.int8),scale,float(clf.intercept_[0])
def matrix(inds,v=None):
 if v is None:v=np.ones(inds.shape,np.float32)
 return csr_matrix((v.ravel(),inds.ravel(),np.arange(0,inds.size+1,N,dtype=np.int32)),shape=(len(inds),H))
local=np.array([j for j in range(41)if j not in {0,6,21,22,23,24,31,32,33}])
R=[]
for name,srcname,drop in [('matched-replay','replay',0.),('contrast','contrast',0.),('contrast-mask45','contrast',.45)]:
 clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
 rng=np.random.default_rng(S);extra=np.asarray([r[srcname]['f']for r in selected],np.int32);yy=np.asarray([r[srcname]['y']for r in selected],np.uint8)
 assert [r['replay']['y']for r in selected]==[r['contrast']['y']for r in selected]
 best=None
 for ep in range(EPOCHS):
  now=time.time();order=rng.permutation(len(tr))
  for k in range(0,len(order),32768):
   m=tr[order[k:k+32768]];inds=np.ascontiguousarray(m[:,3:3+N],np.int32)
   clf.partial_fit(matrix(inds),m[:,2].astype(np.uint8),classes=[0,1],sample_weight=roww[m[:,0]])
  extra_rng=np.random.default_rng(S+ep+1500);ix=extra_rng.permutation(np.tile(np.arange(len(extra)),REPEAT))
  inds=np.ascontiguousarray(extra[ix],np.int32);v=np.ones(inds.shape,np.float32)
  if drop:
   mask=np.flatnonzero(extra_rng.random(len(ix))<drop);v[np.ix_(mask,local)]=0
  clf.partial_fit(matrix(inds,v),yy[ix],classes=[0,1],sample_weight=np.full(len(ix),1.5,np.float32))
  q,scale,bias=quant(clf);z=score(fit,q,scale,bias)
  metrics=max((ev(fit,z,fitgold,t)for t in np.arange(-1.25,1.26,.25)),key=lambda x:(x['sourceMacro'],x['micro']))
  rec={'arm':name,'features':N,'dropProbability':drop,'epoch':ep+1,'scale':scale,'bias':bias,**metrics}
  print(json.dumps(rec),round(time.time()-now,2),flush=True)
  if best is None or (rec['sourceMacro'],rec['micro'])>(best['sourceMacro'],best['micro']):
   best=rec;q.tofile(name+'.bin');Path(name+'.json').write_text(json.dumps(best,indent=2))
 R.append(best)
Path('fit-selection.json').write_text(json.dumps({'arms':R,'winner':max(R,key=lambda x:(x['sourceMacro'],x['micro'])),'criterion':'natural 165 fit only: macro over training-source groups, micro tie-break; synthetic fit/held not used for tuning; benchmark never loaded','epochs':EPOCHS,'repeat':REPEAT,'extraWeight':1.5,'matchedFocalTrain':len(selected),'hardPositions':len(tr),'seed':S},indent=2))
print('FROZEN',json.dumps(R),flush=True)
