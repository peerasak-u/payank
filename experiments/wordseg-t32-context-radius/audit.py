"""Aggregate local-window ambiguity in the reviewed/authored hard training corpus only."""
import re, json, collections, hashlib, unicodedata, pathlib
p=pathlib.Path('../quality-t23-refine/train.jsonl')
source=collections.Counter()
rows=[]
for l in p.open():
 r=json.loads(l);s=r.get('source','');t=r.get('text','');ts=r.get('tokens',[])
 if not (r.get('qualityReviewed') or re.search(r'reviewed|^authored-',s)): continue
 if ''.join(ts)!=t:continue
 source[s]+=1
 rows.append(r)
R=[2,3,5,8,12,16]
# Character boundaries legal per Payank: Thai letters around boundary; never before combining mark or after leading vowel.
TH=re.compile(r'[ก-ฮะ-ฺเ-๎]');MARK=re.compile(r'[ัิีึืฺุู็่้๊๋์ํ๎]');LEAD=re.compile(r'[เแโใไ]')
def norm(t):return re.sub(r'\s+','',unicodedata.normalize('NFC',t))
groups={r:collections.defaultdict(lambda:[0,0]) for r in R}
# Separate groupwise split by canonical normalized row text. This is a diagnostic on training only.
fit={r:collections.defaultdict(lambda:[0,0]) for r in R}
test={r:collections.defaultdict(lambda:[0,0]) for r in R}
total=0
for row in rows:
 t=row['text'];ts=row['tokens'];cuts=set();off=0
 for w in ts:off+=len(w);cuts.add(off)
 split=int(hashlib.sha256(norm(t).encode()).hexdigest()[:2],16)%5==0
 for i in range(1,len(t)):
  if not (TH.fullmatch(t[i-1]) and TH.fullmatch(t[i])) or MARK.fullmatch(t[i]) or LEAD.fullmatch(t[i-1]):continue
  y=int(i in cuts);total+=1
  for radius in R:
   # explicit boundary sentinel, position-sensitive context
   k=(t[max(0,i-radius):i],t[i:i+radius])
   groups[radius][k][y]+=1
   (test if split else fit)[radius][k][y]+=1
out={'source':'Pinned T23 reviewed/authored hard-only, no official benchmark','rows':len(rows),'positions':total,'radius':[]}
for r in R:
 g=groups[r]
 repeated=[a for a in g.values() if sum(a)>=2]
 mixed=[a for a in repeated if min(a)>0]
 seen=[(a,fit[r][k]) for k,a in test[r].items() if k in fit[r]]
 # Only contexts present in fit; this is the upper learnability gap of exact local-string lookup, not a tokenizer performance score.
 correct=sum(a[1 if b[1]>b[0] else 0] for a,b in seen)
 seen_n=sum(sum(a) for a,b in seen)
 test_n=sum(sum(a) for a in test[r].values())
 out['radius'].append({'charactersPerSide':r,'uniqueWindows':len(g),'repeatWindows':len(repeated),'mixedLabelWindows':len(mixed),'repeatPositions':sum(sum(a) for a in repeated),'mixedPositions':sum(sum(a) for a in mixed),'minimumConflictingLabels':sum(min(a) for a in mixed),'withinCorpusOracleBoundaryAccuracy':1-sum(min(a) for a in mixed)/total,'testPositions':test_n,'seenTestPositions':seen_n,'seenTestMajorityAccuracy':correct/seen_n if seen_n else None})
out['caveat']='Identical local string with multiple cut labels can reflect semantic ambiguity OR annotation inconsistency. Exact context majority is a descriptive control only, not a proposed runtime dictionary or word F1. Review labels AI-assisted, not human gold. Row hash split does not imply lexical-family separation. Unicode Python code-point offsets for Thai-only adjacent chars are valid; non-Thai context may include astral symbols.'
with open('radius-aggregate.json','w')as f:json.dump(out,f,indent=2)
print(json.dumps(out,indent=2))
