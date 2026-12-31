"""Direct sparse context encoder; matched same-surface rank vs natural rank and focal replay."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,sys,time,collections,re,hashlib
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
S=20270102;H=2**20;N=81;EPOCHS=5;EXTRA=8192;EXTRA_WEIGHT=2.5
cache=Path(sys.argv[1]);P=json.load(open('partition-private.json'));summary=json.load(open('split-aggregate.json'))
assert summary['trainEligible'],'Too little paired data for controlled training'
rows=[json.loads(l)for l in open('../t23-refine-data/train.jsonl')];external=[json.loads(l)for l in open('../t18-repair-data/dev.jsonl')]
def data(name):return np.memmap(cache/(name+'.u32'),dtype='<u4',mode='r').reshape(-1,N+3)
tr=data('train');fit=data('fit')
assert set(np.unique(tr[:,0])).issubset(P['train']) and set(np.unique(fit[:,0])).issubset(P['fit'])
pvec=json.load(open(cache/'pairs-private.json'))
groups={f:[(P['pairs'][r['id']],r)for r in pvec if P['pairs'][r['id']]['split']==f]for f in ['train','fit','held']}
assert all(len({p['family']for p,_ in groups[f]})>=n for f,n in [('train',10),('fit',3),('held',3)])
# Weighted hard corpus common to all arms.
src=[r['source']for r in rows];names=sorted(set(src));sid={k:i for i,k in enumerate(names)}
source=np.asarray([sid[s]for s in src],np.int32);base=np.asarray([r['weight']for r in rows],np.float32)
review=np.asarray([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in rows])
mass=np.bincount(source[tr[:,0]],weights=base[tr[:,0]],minlength=len(names));pos=mass>0
mult=np.ones(len(mass));mult[pos]=np.clip((np.median(mass[pos])/mass[pos])**.5,.5,2.5)
roww=base*mult[source]*np.where(review,1.15,.8);roww*=base[tr[:,0]].sum()/roww[tr[:,0]].sum();roww=roww.astype(np.float32)
# Matched control positions sampled from reviewed train only, label/source-matched independently for each side.
sourcepos=source[tr[:,0]];revpos=review[tr[:,0]]
pool={}
for s in np.unique(sourcepos[revpos]):
 for y in [0,1]:pool[int(s),y]=np.flatnonzero(revpos&(sourcepos==s)&(tr[:,2]==y))
fallback={y:np.flatnonzero(revpos&(tr[:,2]==y))for y in [0,1]}
pair_groups=collections.defaultdict(list)
for j,(p,r) in enumerate(groups['train']):pair_groups[P['contexts'][p['plus']]['familyGroup']].append(j)
families=sorted(pair_groups)
# One fixed random control pair per genuine pair; the number of unique pair identities and repetitions match.
rng_control=np.random.default_rng(S+1777);natural_pairs={};fallback_count=0
for j,(p,r) in enumerate(groups['train']):
 pair=[]
 for y,side in [(1,'plus'),(0,'minus')]:
  idx=P['contexts'][p[side]]['row'];pl=pool.get((int(source[idx]),y),np.empty(0,np.int64))
  if not len(pl):pl=fallback[y];fallback_count+=1
  pair.append(tr[rng_control.choice(pl),3:].copy())
 natural_pairs[j]=pair
def extras(epoch,arm):
 rng=np.random.default_rng(S+999+epoch);ids=[]
 # Balance related families, then choose a real pair uniformly within each.
 for j in range(EXTRA//2):
  fam=families[j%len(families)];ids.append(rng.choice(pair_groups[fam]))
 rng.shuffle(ids)
 pp=[];mm=[]
 for j in ids:
  p,r=groups['train'][j]
  if arm.startswith('natural-'):
   a,b=natural_pairs[j];pp.append(a);mm.append(b)
  else:pp.append(r['plus']);mm.append(r['minus'])
 plus=np.asarray(pp,np.int32);minus=np.asarray(mm,np.int32)
 if arm.endswith('-replay'):
  inds=np.stack([plus,minus],axis=1).reshape(EXTRA,N)
  X=csr_matrix((np.ones(inds.size,np.float32),inds.ravel(),np.arange(0,inds.size+1,N,dtype=np.int32)),shape=(EXTRA,H))
 else:
  # Shared features cancel algebraically; positive and negated copies balance labels/intercept.
  ab=np.concatenate([plus,minus],axis=1)
  inds=np.repeat(ab[:,None,:],2,axis=1).reshape(EXTRA,2*N)
  vals=np.tile(np.r_[np.ones(N,np.float32),-np.ones(N,np.float32)],(EXTRA,1));vals[1::2]*=-1
  X=csr_matrix((vals.ravel(),inds.ravel(),np.arange(0,inds.size+1,2*N,dtype=np.int32)),shape=(EXTRA,H));X.sum_duplicates();X.eliminate_zeros()
 return X,np.tile(np.asarray([1,0],np.uint8),EXTRA//2),0
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
u16=lambda s:len(s.encode('utf-16-le'))//2
def gold(ids):
 out={}
 for i in ids:
  r=external[i];txt=r['text'];runs=[(u16(txt[:m.start()]),u16(txt[:m.end()]))for m in thai.finditer(txt)];loc=0;g=set()
  for w in r['tokens']:
   b=loc+u16(w)
   if any(a<=loc<b<=c for a,c in runs):g.add((loc,b))
   loc=b
  out[i]=(runs,g,r['source'])
 return out
def scores(d,q,scale,bias):
 z=np.empty(len(d),np.float32)
 for j in range(0,len(d),32768):z[j:j+32768]=q[d[j:j+32768,3:]].sum(1,dtype=np.int32)*scale+bias
 return z
def evalscores(d,z,gold,threshold):
 cuts=collections.defaultdict(set)
 for i,t in d[z>threshold,:2]:cuts[int(i)].add(int(t))
 a=b=c=exact=extra=missing=0;src=collections.defaultdict(lambda:[0,0,0])
 for i,(runs,g,s)in gold.items():
  pred=set()
  for lo,hi in runs:
   cc=[lo]+sorted(t for t in cuts[i]if lo<t<hi)+[hi];pred.update(zip(cc,cc[1:]))
  n=len(g&pred);a+=n;b+=len(pred);c+=len(g);exact+=g==pred;gp={v for _,v in g};pp={v for _,v in pred};extra+=len(pp-gp);missing+=len(gp-pp);A=src[s];A[0]+=n;A[1]+=len(pred);A[2]+=len(g)
 return {'wordF1':2*a/(b+c),'sourceMacro':float(np.mean([2*x/(y+z)for x,y,z in src.values()if y+z])),'matched':a,'predicted':b,'gold':c,'exactRows':exact,'rows':len(gold),'extra':extra,'missing':missing}
def pm(q,scale,bias,threshold,fold):
 g=groups[fold];plus=np.asarray([r['plus']for p,r in g],np.int32);minus=np.asarray([r['minus']for p,r in g],np.int32)
 zp=q[plus].sum(1,dtype=np.int32)*scale+bias;zm=q[minus].sum(1,dtype=np.int32)*scale+bias
 pos=zp>threshold;neg=zm<=threshold;both=pos&neg;per=collections.defaultdict(list)
 kinds=collections.defaultdict(lambda:{'pairs':0,'cutCorrect':0,'joinCorrect':0,'bothCorrect':0,'rankCorrect':0,'families':set()})
 for j,(p,r)in enumerate(g):
  group=P['contexts'][p['plus']]['familyGroup'];per[group].append(int(both[j]));k=kinds[p['kind']];k['pairs']+=1;k['cutCorrect']+=int(pos[j]);k['joinCorrect']+=int(neg[j]);k['bothCorrect']+=int(both[j]);k['rankCorrect']+=int(zp[j]>zm[j]);k['families'].add(group)
 for k in kinds.values():k['families']=len(k['families'])
 return {'pairs':len(g),'relatedFamilies':len(per),'cutCorrect':int(pos.sum()),'joinCorrect':int(neg.sum()),'bothCorrect':int(both.sum()),'bothRate':float(both.mean()),'familyMacroBoth':float(np.mean([np.mean(v)for v in per.values()])),'rankCorrect':int((zp>zm).sum()),'rankTie':int((zp==zm).sum()),'meanMargin':float((zp-zm).mean()),'byKind':dict(kinds)}
def quant(clf):
 co=clf.coef_.astype(np.float32).ravel();scale=max(1e-8,float(np.quantile(abs(co),.99995))/127);return np.clip(np.rint(co/scale),-127,127).astype(np.int8),scale,float(clf.intercept_[0])
fg=gold(P['fit']);R=[];fallback_total=0
for arm in ['base81','natural-replay','context-replay','natural-rank','context-rank']:
 clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True);rng=np.random.default_rng(S);best=None
 for ep in range(EPOCHS):
  now=time.time();order=rng.permutation(len(tr))
  for k in range(0,len(order),32768):
   m=tr[order[k:k+32768]];inds=np.ascontiguousarray(m[:,3:],np.int32)
   X=csr_matrix((np.ones(inds.size,np.float32),inds.ravel(),np.arange(0,inds.size+1,N,dtype=np.int32)),shape=(len(m),H));clf.partial_fit(X,m[:,2].astype(np.uint8),classes=[0,1],sample_weight=roww[m[:,0]])
  if arm!='base81':
   X,y,fb=extras(ep,arm);fallback_total+=fb;clf.partial_fit(X,y,classes=[0,1],sample_weight=np.full(EXTRA,EXTRA_WEIGHT,np.float32))
  q,scale,bias=quant(clf);z=scores(fit,q,scale,bias);C=[]
  for th in np.arange(-1.5,2.01,.25):
   f=evalscores(fit,z,fg,th);m=pm(q,scale,bias,th,'fit')
   # General independent fit dominates selection; family-balanced exact paired success gets 15%.
   v=.85*(.5*f['wordF1']+.5*f['sourceMacro'])+.15*m['familyMacroBoth'];C.append((v,th,f,m))
  v,th,f,m=max(C,key=lambda x:(x[0],x[2]['wordF1']))
  rec={'arm':arm,'features':N,'epoch':ep+1,'scale':scale,'bias':bias,'threshold':float(th),'selectionObjective':float(v),**f,'pairFit':m};print(json.dumps(rec),'elapsed',round(time.time()-now,2),flush=True)
  if best is None or v>best['selectionObjective']:best=rec;q.tofile(arm+'.bin');Path(arm+'.json').write_text(json.dumps(best,indent=2))
 R.append(best)
F={'arms':R,'winner':max(R,key=lambda r:r['selectionObjective']),'criterion':'0.85*(0.5 independent Thai word micro F1 + 0.5 independent source macro F1) + 0.15 independent paired group-macro both correct; fit only','epochs':EPOCHS,'seed':S,'trainingPositions':len(tr),'extraPositionsPerEpochAugmentedArms':EXTRA,'extraPositionWeight':EXTRA_WEIGHT,'naturalRankSourceMatchFallbackPairs':fallback_count,'fitRows':len(fg)}
Path('fit-selection.json').write_text(json.dumps(F,indent=2));print('FROZEN',json.dumps(R),flush=True)
# Held only after every arm is selected and quantized.
held=data('held');hg=gold(P['held']);out=[]
for r in R:
 q=np.fromfile(r['arm']+'.bin',np.int8);z=scores(held,q,r['scale'],r['bias']);out.append({'arm':r['arm'],'held':evalscores(held,z,hg,r['threshold']),'pairHeld':pm(q,r['scale'],r['bias'],r['threshold'],'held'),'sha256':hashlib.sha256(q.tobytes()).hexdigest()})
Path('held-aggregate.json').write_text(json.dumps(out,indent=2));print('HELD',json.dumps(out),flush=True)
