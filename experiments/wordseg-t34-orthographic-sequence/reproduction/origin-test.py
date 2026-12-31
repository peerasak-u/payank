import json,sys,collections,hashlib,pathlib,re
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score,balanced_accuracy_score,confusion_matrix
from grammar import Grammar
root=pathlib.Path('..');raw=[json.loads(l)for l in open(sys.argv[1])]
names=json.load(open('../arena-t33-spelling-class/feature-names.json'))
def lab(r):
 l=r['label'].lower().strip()
 if l in ('native','thai','native-thai','native_thai'):return 'native'
 if l in ('pali','sanskrit','indic','dual','pali-sanskrit','pali_sanskrit','pali/sanskrit'):return 'indic'
 if l in ('khmer','khmer-origin'):return 'khmer'
 if l in ('modern','english','chinese','japanese','french','modern-loan'):return 'modern'
by=collections.defaultdict(list)
for r in raw:
 if lab(r):by[r['word']].append(r)
clean=[];conflicts=0
for w,rs in by.items():
 if len({lab(r)for r in rs})!=1:conflicts+=1;continue
 r=rs[0]
 if any(z.get('split')=='held'for z in rs):r={**r,'split':'held'}
 elif any(z.get('split')=='fit'for z in rs):r={**r,'split':'fit'}
 clean.append({**r,'coarse':lab(r),'familyKey':str(r.get('family')or w).strip()})
parent=list(range(len(clean)))
def find(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
def union(i,j):
 a,b=find(i),find(j)
 if a!=b:parent[a]=b
for i,a in enumerate(clean):
 for j in range(i):
  b=clean[j]
  if a['familyKey']==b['familyKey'] or (a['coarse']==b['coarse'] and min(len(a['word']),len(b['word']))>=4 and (a['word']in b['word']or b['word']in a['word'])):union(i,j)
grp=np.array([str(find(i))for i in range(len(clean))]);splits=np.array([r.get('split','unspecified')for r in clean],object)
for g in set(grp):
 ix=grp==g
 if 'held'in splits[ix]:splits[ix]='held'
 elif 'fit'in splits[ix]:splits[ix]='fit'
X=np.asarray([r['x']for r in clean]);y=np.asarray([r['coarse']for r in clean]);Q=[r['seq']for r in clean];labels=sorted(set(y))
tr=np.flatnonzero(np.isin(splits,['train','fit']));te=np.flatnonzero(splits=='held')
assert set(y[tr])==set(y[te])==set(labels) and not set(grp[tr])&set(grp[te])
def metric(p):
 yy=y[te];return {'balancedAccuracy':balanced_accuracy_score(yy,p),'accuracy':accuracy_score(yy,p),'confusion':confusion_matrix(yy,p,labels=labels).tolist(),'perClassRecall':{k:float((p[yy==k]==k).mean())for k in labels}}
def logistic(a,b):
 m=make_pipeline(StandardScaler(),LogisticRegression(C=.5,class_weight='balanced',max_iter=1200,random_state=3312));m.fit(a,y[tr]);return m.predict(b)
G=Grammar([Q[i]for i in tr],y[tr]);out={'inputRows':len(raw),'eligible':len(clean),'conflicts':conflicts,'trainCounts':dict(collections.Counter(y[tr])),'heldCounts':dict(collections.Counter(y[te])),'familyGroupsTrain':len(set(grp[tr])),'familyGroupsHeld':len(set(grp[te])),'labels':labels,'models':{}}
out['models']['geometry']=metric(logistic(X[tr,:2],X[te,:2]));out['models']['raw_shape']=metric(logistic(X[tr],X[te]))
# Cross-fit calibration prevents fitting downstream on its own class-conditional scores.
cv=list(StratifiedGroupKFold(n_splits=5,shuffle=True,random_state=3412).split(X[tr],y[tr],grp[tr]))
OOF={o:np.zeros((len(tr),len(labels),4))for o in [0,1,2]}
for a,b in cv:
 g=Grammar([Q[tr[i]]for i in a],y[tr[a]])
 assert g.classes==labels
 for o in OOF:OOF[o][b]=g.scores([Q[tr[i]]for i in b],o)
for o in [0,1,2]:
 z=G.scores([Q[i]for i in te],o);p=np.asarray(labels)[z.mean(2).argmax(1)]
 out['models']['generative_order'+str(o)]=metric(p)
 f=OOF[o].reshape(len(tr),-1);h=z.reshape(len(te),-1)
 out['models']['geometry_calibrated_order'+str(o)]=metric(logistic(np.concatenate([X[tr,:2],f],1),np.concatenate([X[te,:2],h],1)))
 out['models']['shape_calibrated_order'+str(o)]=metric(logistic(np.concatenate([X[tr],f],1),np.concatenate([X[te],h],1)))
out['sourceHeldAbstractGrammar']=G.save('origin-sourceheld-grammar.json')
# Boundary auxiliary refit uses same prior family reservation policy as T33; no independent exact word.
reserved=set()
for f in ['arena-t26-lexical-dropout/partition-private.json','arena-t27-counterfactual/partition-private.json','arena-t28-native-indic/partition-private.json','arena-t29-marker-stratified/partition-private.json']:
 p=root/f
 if p.exists():
  for g in json.load(p.open()).get('groups',[]):reserved.update(g.get('signatures',[]))
p=root/'arena-t32-contextual-pair-training/partition-private.json'
if p.exists():
 for c in json.load(p.open()).get('contexts',[]):
  if c.get('split')in ('fit','held'):
   w=c['family'];reserved.update(w[i:i+5]for i in range(max(1,len(w)-4)))
hold_words=set()
for l in open(root/'t18-repair-data/dev.jsonl'):hold_words.update(json.loads(l)['tokens'])
eligible=[];excluded=collections.Counter()
for i,r in enumerate(clean):
 w=r['word']
 if w in hold_words:excluded['independentExactWord']+=1
 elif any(t in w for t in reserved):excluded['reservedSignature']+=1
 else:eligible.append(i)
assert all(clean[i]['word']not in hold_words and not any(t in clean[i]['word']for t in reserved)for i in eligible)
A=Grammar([Q[i]for i in eligible],y[eligible]);out['auxiliaryRefit']={'rows':len(eligible),'classCounts':dict(collections.Counter(y[eligible])),'excluded':dict(excluded),'zeroReservedOverlap':True,**A.save('origin-boundary-grammar.json')}
out['caveat']='Same reused T33 source-held split; exploratory, not independent proof. Pedagogical example selection and parser ambiguity. No official benchmark metrics. Calibration uses group-crossfit train scores, no held fitting.'
open('origin-aggregate.json','w').write(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
