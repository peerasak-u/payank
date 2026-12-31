"""Audit private authored focal contrasts against pinned corpora and earlier reserved
identities. This script emits only aggregate counts and must not print rows."""
import json,sys,re,unicodedata as ud
from pathlib import Path
P=Path(sys.argv[1] if len(sys.argv)>1 else '..');D=Path(sys.argv[2] if len(sys.argv)>2 else 'contrast-private.json')
def read(p):return [json.loads(l)for l in Path(p).open()if l.strip()]
hard=read(P/'t23-refine-data/train.jsonl');pseudo=read(P/'arena-distill/t21-pseudo-combined/pseudo-texts.jsonl');aug=read(P/'arena-t29-loan-contrast/synthetic-train-private.jsonl')
text='\x00'.join(ud.normalize('NFC',r['text'])for r in hard+pseudo+aug)
rows=json.load(D.open());prior=set()
for path in ['arena-t26-lexical-dropout/partition-private.json','arena-t27-counterfactual/partition-private.json','arena-t28-native-indic/partition-private.json','arena-t29-marker-stratified/partition-private.json']:
 for g in json.load((P/path).open())['groups']:prior.update(g['signatures'])
for name in ['synthetic-held-private.jsonl','synthetic-fit-private.jsonl']:
 for r in read(P/'arena-t29-loan-contrast'/name):
  t=r['target']
  if len(t)>=5:prior.update(t[j:j+5]for j in range(len(t)-4))
  elif len(t)>=3:prior.add(t)
norm=lambda x:re.sub(r'\s+','',ud.normalize('NFC',x))
natural=set(norm(r['text']) for r in read(P/'t18-repair-data/dev.jsonl'))
errors={'normalizedAuthoredExactInNaturalDev':0,'exactAuthoredTextInPinnedOrAug':0,'targetSignatureInPinnedOrAug':0,'crossFoldTargetSignature':0,'priorDiagnosticSignatureInAuthoredText':0,'focalSpanMismatch':0,'focalCueMismatch':0}
for r in rows:
 errors['normalizedAuthoredExactInNaturalDev']+=int(norm(r['text']) in natural)
 errors['exactAuthoredTextInPinnedOrAug']+=int(r['text']in text)
 errors['targetSignatureInPinnedOrAug']+=int(r['fold']!='train' and any(s in text for s in r['signatures']))
 errors['crossFoldTargetSignature']+=int(any(any(s in y['text']for s in r['signatures']) for y in rows if y['fold']!=r['fold']))
 errors['priorDiagnosticSignatureInAuthoredText']+=int(any(s in r['text']for s in prior))
 errors['focalSpanMismatch']+=int(r['text'][r['start']:r['end']]!=''.join(r['tokens']))
 errors['focalCueMismatch']+=int(r['text'][r['cutPosition']-1:r['cutPosition']+1]!=r['cue'])
print(json.dumps({'authoredRows':len(rows),'pinnedHard':len(hard),'pinnedPseudo':len(pseudo),'otherAuthoredTrainingAudited':len(aug),'allChecksPassed':not any(errors.values()),'violations':errors},indent=2))
assert not any(errors.values()),'Audit failed; do not publish or score this candidate'
