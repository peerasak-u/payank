import json,collections,sys,hashlib,pathlib,re
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import balanced_accuracy_score,confusion_matrix,accuracy_score
from sklearn.pipeline import make_pipeline
root=pathlib.Path('..');names=json.load(open('feature-names.json'));n=len(names)
raw=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]
# Primary coarse labels avoid claiming exact Pali vs Sanskrit for dual/mixed origin.
def lab(r,fine=False):
 l=r['label'].lower().strip()
 if l in ('native','thai','native-thai','native_thai'):return 'native'
 if l in ('pali','sanskrit'):return l if fine else 'indic'
 if l in ('indic','dual','pali-sanskrit','pali_sanskrit','pali/sanskrit'):return None if fine else 'indic'
 if l in ('khmer','khmer-origin'):return 'khmer'
 if l in ('modern','english','chinese','japanese','french','modern-loan'):return 'modern'
 return None
# Existing reserved signatures used for independent family-held experiments.
# Source-origin data is not segmentation gold, but conservatively reserve prior families anyway.
reserved=set()
for f in ['arena-t26-lexical-dropout/partition-private.json','arena-t27-counterfactual/partition-private.json','arena-t28-native-indic/partition-private.json','arena-t29-marker-stratified/partition-private.json']:
 p=root/f
 if p.exists():
  d=json.load(p.open())
  for g in d.get('groups',[]):reserved.update(g.get('signatures',[]))
# Prior same-surface challenge families.
p=root/'arena-t32-contextual-pair-training/partition-private.json'
if p.exists():
 d=json.load(p.open())
 for c in d.get('contexts',[]):
  if c.get('split') in ('fit','held'):
   w=c['text'][c['a']:c['b']]
   reserved.update(w[i:i+5] for i in range(max(1,len(w)-4)))
# Also exclude all exact independent diagnostic word tokens, to prevent auxiliary labels
# giving a direct word identity from the independent natural set.
hold_words=set()
for l in open(root/'t18-repair-data/dev.jsonl'):
 r=json.loads(l);hold_words.update(r['tokens'])
by=collections.defaultdict(list)
for r in raw:
 if lab(r) and len(r.get('x',[]))==n:by[r['word']].append(r)
conflicts=0;excluded=collections.Counter();clean=[]
for w,rs in by.items():
 labs={lab(r) for r in rs}
 if len(labs)!=1:conflicts+=1;continue
 # Full source-held origin audit retains clean isolated examples. Exclusions only apply to separate boundary refit below.
 # Prefer an explicitly identified single source class over dual Indic (but don't manufacture disagreements).
 r=rs[0]
 if any(z.get('split')=='held' for z in rs):r={**r,'split':'held'}
 elif any(z.get('split')=='fit' for z in rs):r={**r,'split':'fit'}
 if len({lab(k,True) for k in rs if lab(k,True)})>1:
  r={**r,'label':'indic'}
 family=str(r.get('family') or w).strip()
 clean.append({**r,'coarse':lab(r),'familyKey':family})
# Group variants using a conservative graph: same family ID, or a >=4-character shorter
# word wholly contained in larger word, and same class. Avoid merging across language labels.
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
  if a['familyKey']==b['familyKey'] or (a['coarse']==b['coarse'] and min(len(a['word']),len(b['word']))>=4 and (a['word'] in b['word'] or b['word'] in a['word'])):union(i,j)
grp=np.array([str(find(i)) for i in range(len(clean))])
# If a morphological family crosses supplied source splits, move the whole family to held.
splits=np.array([str(r.get('split') or 'unspecified') for r in clean],dtype=object)
for g in set(grp):
 ix=grp==g
 if 'held' in splits[ix]:splits[ix]='held'
 elif 'fit' in splits[ix]:splits[ix]='fit'
# Some sources may not assign splits; use group CV overall and never call mixed rows source-held.

X=np.array([r['x'] for r in clean],dtype=float)
geometry=[names.index(x) for x in ['length','syllableCount']]
def idx(pred):return sorted(set(geometry+[i for i,k in enumerate(names) if pred(k)]))
arms={
 'geometry':geometry,
 'consonant':idx(lambda k: any(z in k.lower() for z in ['consonant','varga','palicompatible','onset','rare','sibilants','rrpair','firstc'])),
 'written_coda':idx(lambda k: any(z in k.lower() for z in ['coda','lastc','lastchar'])),
 'vowels':idx(lambda k: 'vowel' in k.lower() or 'weak' in k.lower() or 'rrpair' in k.lower()),
 'tones_and_marks':idx(lambda k:any(z in k.lower() for z in ['tone','mark','niggahita','pinthu','silent'])),
 'full':list(range(n))}
def evaluate(y,X,grp,arms):
 labels=sorted(set(y));min_groups=min(len(set(grp[y==k])) for k in labels);splits=min(5,min_groups)
 if splits<2:return {'classes':labels,'error':'insufficient distinct families'}
 # fixed CV, no hyperparameter search: L2 regularized multinomial logistic.
 cv=list(StratifiedGroupKFold(n_splits=splits,shuffle=True,random_state=3312).split(X,y,grp))
 out={}
 for arm,cols in arms.items():
  pred=np.empty(len(y),dtype=object)
  for i,j in cv:
   model=make_pipeline(StandardScaler(),LogisticRegression(C=.5,class_weight='balanced',max_iter=1200,random_state=3312))
   model.fit(X[i][:,cols],y[i]);pred[j]=model.predict(X[j][:,cols])
  out[arm]={'features':len(cols),'balancedAccuracy':balanced_accuracy_score(y,pred),'accuracy':accuracy_score(y,pred),'confusion':confusion_matrix(y,pred,labels=labels).tolist(),'perClassRecall':{k:float((pred[y==k]==k).mean()) for k in labels}}
 return {'folds':splits,'classCounts':dict(collections.Counter(y)),'classGroups':{k:len(set(grp[y==k])) for k in labels},'labels':labels,'arms':out}
def source_held(y,X,grp,splits,arms):
  labels=sorted(set(y));i=np.flatnonzero(np.isin(splits,['train','fit']));j=np.flatnonzero(splits=='held')
  if set(y[i])!=set(labels) or set(y[j])!=set(labels) or set(grp[i])&set(grp[j]):
   return {'error':'source-held split lacks classes or has group overlap','trainCounts':dict(collections.Counter(y[i])),'heldCounts':dict(collections.Counter(y[j]))}
  out={}
  for arm,cols in arms.items():
   model=make_pipeline(StandardScaler(),LogisticRegression(C=.5,class_weight='balanced',max_iter=1200,random_state=3312))
   model.fit(X[i][:,cols],y[i]);pred=model.predict(X[j][:,cols]);yy=y[j]
   out[arm]={'features':len(cols),'balancedAccuracy':balanced_accuracy_score(yy,pred),'accuracy':accuracy_score(yy,pred),'confusion':confusion_matrix(yy,pred,labels=labels).tolist(),'perClassRecall':{k:float((pred[yy==k]==k).mean()) for k in labels}}
   for geom,gn in [(1,'lengthMatched'),(2,'lengthAndSyllableMatched')]:
    bins=[tuple(v[:geom].astype(int)) for v in X[j]]
    count=collections.Counter((b,k) for b,k in zip(bins,yy))
    weights=np.asarray([min(count[b,z] for z in labels)/count[b,k] for b,k in zip(bins,yy)])
    if weights.sum()>0:
     out[arm][gn]={'effectiveBalancedRows':float(weights.sum()),'supportRows':int((weights>0).sum()),'balancedAccuracy':balanced_accuracy_score(yy,pred,sample_weight=weights)}
  return {'trainCounts':dict(collections.Counter(y[i])),'heldCounts':dict(collections.Counter(y[j])),'heldGroups':len(set(grp[j])),'labels':labels,'arms':out}
y=np.array([r['coarse'] for r in clean])
out={'inputRows':len(raw),'distinctLabeledWords':len(by),'crossCoarseConflictExcluded':conflicts,'excluded':dict(excluded),'eligible':len(clean),'familyGroups':len(set(grp)),'classSourceCounts':{k:dict(collections.Counter(str(r.get('sourceGroup') or r.get('source_id') or r.get('source','unknown')) for r in clean if r['coarse']==k)) for k in sorted(set(y))},'coarse':evaluate(y,X,grp,arms),'coarseSourceHeld':source_held(y,X,grp,splits,arms)}
fine_y=[lab(r,True) for r in clean];fine_mask=np.array([x is not None for x in fine_y]);fine_y=np.array([str(x) for x in fine_y])
out['binaryNativeIndicSourceHeld']=source_held(y[np.isin(y,['native','indic'])],X[np.isin(y,['native','indic'])],grp[np.isin(y,['native','indic'])],splits[np.isin(y,['native','indic'])],arms)
out['fine']=evaluate(fine_y[fine_mask],X[fine_mask],grp[fine_mask],arms);out['fineSourceHeld']=source_held(fine_y[fine_mask],X[fine_mask],grp[fine_mask],splits[fine_mask],arms)
sel=['length','syllableCount','rareConsonants','indicSibilants','indicVowelsIndependent','rrPair','paliCompatiblePairs','crossVargaPairs','codaCanonical','codaAltK','codaAltT','codaAltP','codaAltN','codaWrittenJorNya','codaWrittenRorL','thaiTone1','thaiTone2','thaiTone34','silentMark','shortMark','vowelLeadMaiMuan','vowelLeadMaiMalai','vowelAm','shortWeakInitial','unknownSyllables']
out['meansByCoarseClass']={k:{v:float(X[y==k,names.index(v)].mean()) for v in sel} for k in sorted(set(y))}
out['caveat']='Curated externally sourced example words may be selected for pedagogical cues, not representative class population. Family-grouped out-of-fold scores are illustrative, not proof of etymology or word boundary. No exact lexical identities used as inference features. No benchmark data/labels. Payank structural syllable parses may be wrong.'
# Separate candidate-boundary auxiliary refit, excluding exact natural diagnostic words and
# all prior held signatures from isolated labels. Predeclared refit all remainder after origin audit.
keep=[]
for r in clean:
 w=r['word']
 if w in hold_words:excluded['natural-exact-word']+=1;keep.append(False)
 elif any(t in w for t in reserved):excluded['reserved-signature']+=1;keep.append(False)
 else:keep.append(True)
keep=np.array(keep);X,y=X[keep],y[keep]
out['boundaryAuxiliaryRefit']={'rows':len(y),'classCounts':dict(collections.Counter(y)),'excluded':dict(excluded),'policy':'refit fixed model only for separate boundary diagnostic, no exact diagnostic words nor reserved target signatures'}
open('class-aggregate.json','w').write(json.dumps(out,indent=2,ensure_ascii=False))
model=make_pipeline(StandardScaler(),LogisticRegression(C=.5,class_weight='balanced',max_iter=1200,random_state=3312));model.fit(X,y)
s,c=model.steps[0][1],model.steps[1][1]
# class conditional diagonal Gaussian density based on shape; fit only eligible words.
groups={}
for k in c.classes_:
 z=X[y==k];groups[k]={'mean':z.mean(0).tolist(),'std':np.maximum(z.std(0),.4).tolist()}
frozen={'featureNames':names,'classes':c.classes_.tolist(),'scaleMean':s.mean_.tolist(),'scaleStd':s.scale_.tolist(),'coef':c.coef_.tolist(),'bias':c.intercept_.tolist(),'shapeDensity':groups,'scope':'Isolated spelling diagnostic, not standalone word segmenter; no word strings in model'}
b=json.dumps(frozen,separators=(',',':'),ensure_ascii=False).encode();open('orthographic-class-model.json','wb').write(b)
print(json.dumps({'eligible':len(clean),'groups':len(set(grp)),'coarse':out['coarse'],'coarseSourceHeld':out['coarseSourceHeld'],'fineSourceHeld':out['fineSourceHeld'],'modelBytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'excluded':dict(excluded)},indent=2,ensure_ascii=False))
