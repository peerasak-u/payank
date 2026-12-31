import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,sys,time,collections,re,hashlib
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
S=3501;H=2**20;EPOCHS=5;cache=Path(sys.argv[1]);P=json.load(open('partition-private.json'))
R=[json.loads(l)for l in open('../quality-t23-refine/train.jsonl')];E=[json.loads(l)for l in open('../t18-repair-data/dev.jsonl')]
def data(k):return np.memmap(cache/(k+'.u32'),dtype='<u4',mode='r').reshape(-1,93)
tr=data('train');fit=data('fit')
assert set(np.unique(tr[:,0])).issubset(P['train']) and set(np.unique(fit[:,0])).issubset(P['fit'])
src=[r['source']for r in R];names=sorted(set(src));sid={k:i for i,k in enumerate(names)}
source=np.asarray([sid[s]for s in src],np.int32);base=np.asarray([r['weight']for r in R],np.float32);review=np.asarray([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in R])
mass=np.bincount(source[tr[:,0]],weights=base[tr[:,0]],minlength=len(names));pos=mass>0;mult=np.ones(len(mass));mult[pos]=np.clip((np.median(mass[pos])/mass[pos])**.5,.5,2.5)
roww=(base*mult[source]*np.where(review,1.15,.8));roww*=base[tr[:,0]].sum()/roww[tr[:,0]].sum();roww=roww.astype(np.float32)
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+');u16=lambda s:len(s.encode('utf-16-le'))//2
def gold(ids,rows,family=None):
 targets=collections.defaultdict(set)
 if family is not None:
  for g in P['groups']:
   if g['fold']==family:
    for i in g['goldRows']:targets[i].add(g['target'])
 out={}
 for i in ids:
  r=rows[i];txt=r['text'];runs=[(u16(txt[:m.start()]),u16(txt[:m.end()]))for m in thai.finditer(txt)];a=0;g=set();f=set()
  for w in r['tokens']:
   b=a+u16(w)
   if any(lo<=a<b<=hi for lo,hi in runs):
    g.add((a,b))
    if w in targets[i]:f.add((a,b))
   a=b
  out[i]=(runs,g,f,r['source'])
 return out
def cols(mode):
 if mode=='base':return np.arange(4,45)
 if mode=='geometry':return np.arange(4,69)
 return np.r_[np.arange(4,45),np.arange(69,93)]
def scores(d,q,s,b,mode):
 z=np.empty(len(d),np.float32);c=cols(mode)
 for j in range(0,len(d),32768):z[j:j+32768]=q[d[j:j+32768,c]].sum(1,dtype=np.int32)*s+b
 return z
def metric(d,z,gold,threshold):
 cuts=collections.defaultdict(set);preds=z>threshold
 for i,t in d[preds,:2]:cuts[int(i)].add(int(t))
 a=b=c=exact=extra=missing=fc=ft=0;src=collections.defaultdict(lambda:[0,0,0])
 for i,(runs,g,f,s)in gold.items():
  p=set()
  for lo,hi in runs:
   cc=[lo]+sorted(t for t in cuts[i]if lo<t<hi)+[hi];p.update(zip(cc,cc[1:]))
  n=len(g&p);a+=n;b+=len(p);c+=len(g);exact+=p==g;fc+=len(p&f);ft+=len(f)
  gp={v for _,v in g};pp={v for _,v in p};extra+=len(pp-gp);missing+=len(gp-pp);A=src[s];A[0]+=n;A[1]+=len(p);A[2]+=len(g)
 j=d[:,3]>0;truth=d[:,2]>0
 return{'wordF1':2*a/(b+c),'sourceMacro':float(np.mean([2*x/(y+z)for x,y,z in src.values()if y+z])),'matched':a,'predicted':b,'gold':c,'exactRows':exact,'rows':len(gold),'extra':extra,'missing':missing,'focalMatched':fc,'focalGold':ft,'focalRecall':fc/ft if ft else None,'junctionBoundaryAccuracy':float((preds[j]==truth[j]).mean()),'interiorBoundaryAccuracy':float((preds[~j]==truth[~j]).mean()),'junctionPositions':int(j.sum())}
def quant(clf):
 co=clf.coef_.astype(np.float32).ravel();s=max(1e-8,float(np.quantile(abs(co),.99995))/127);return np.clip(np.rint(co/s),-127,127).astype(np.int8),s,float(clf.intercept_[0])
F=gold(P['fit'],E);A=[]
for mode in ['base','geometry','grammar']:
 c=cols(mode);nfeat=len(c);clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True);rng=np.random.default_rng(S);best=None
 for ep in range(EPOCHS):
  now=time.time();order=rng.permutation(len(tr))
  for k in range(0,len(order),32768):
   m=tr[order[k:k+32768]];inds=np.ascontiguousarray(m[:,c],np.int32)
   X=csr_matrix((np.ones(inds.size,np.float32),inds.ravel(),np.arange(0,inds.size+1,nfeat,dtype=np.int32)),shape=(len(m),H));clf.partial_fit(X,m[:,2].astype(np.uint8),classes=[0,1],sample_weight=roww[m[:,0]])
  q,s,b=quant(clf);z=scores(fit,q,s,b,mode)
  vals=[]
  for th in np.arange(-1.5,1.51,.25):
   m=metric(fit,z,F,th);v=.5*m['wordF1']+.5*m['sourceMacro'];vals.append((v,th,m))
  v,th,m=max(vals,key=lambda a:(a[0],a[2]['wordF1']))
  rec={'arm':mode,'features':nfeat,'epoch':ep+1,'scale':s,'bias':b,'threshold':float(th),'selectionObjective':float(v),**m};print(json.dumps(rec),'elapsed',round(time.time()-now,2),flush=True)
  if best is None or v>best['selectionObjective']:best=rec;q.tofile(mode+'.bin');Path(mode+'.json').write_text(json.dumps(best,indent=2))
 A.append(best)
out={'arms':A,'winner':max(A,key=lambda a:a['selectionObjective']),'criterion':'0.5 independent Thai word micro + 0.5 source macro, fit natural 165 only; family fit/held and independent held diagnostics after all frozen','epochs':EPOCHS,'seed':S,'trainingPositions':len(tr),'trainingJunctionPositions':int((tr[:,3]>0).sum())}
Path('fit-selection.json').write_text(json.dumps(out,indent=2));print('FROZEN',json.dumps(A),flush=True)
sets={'held':(data('held'),gold(P['held'],E)),'familyFit':(data('familyFit'),gold(P['familyFit'],R,0)),'familyHeld':(data('familyHeld'),gold(P['familyHeld'],R,1))}
O=[]
for a in A:
 q=np.fromfile(a['arm']+'.bin',np.int8);m={'arm':a['arm'],'sha256':hashlib.sha256(q.tobytes()).hexdigest()}
 for k,(d,g)in sets.items():m[k]=metric(d,scores(d,q,a['scale'],a['bias'],a['arm']),g,a['threshold'])
 O.append(m)
Path('held-aggregate.json').write_text(json.dumps(O,indent=2));print('HELD',json.dumps(O),flush=True)
