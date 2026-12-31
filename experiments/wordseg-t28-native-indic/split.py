"""Use only pinned hard rows; reserve target lexical families by 5-character contiguous substrings."""
from pathlib import Path
import json,hashlib,re,random,collections
P=Path('../t23-refine-data/train.jsonl')
assert hashlib.sha256(P.read_bytes()).hexdigest()=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
rows=[json.loads(l) for l in P.open()]
thai=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$')
review=lambda r:r.get('qualityReviewed',False) or r['source'].startswith('authored-') or 'reviewed' in r['source']
usable=[i for i,r in enumerate(rows) if review(r) and r['text']==''.join(r['tokens'])]
word_rows=collections.defaultdict(set)
for i in usable:
    for w in set(rows[i]['tokens']):
        if 6<=len(w)<=14 and thai.fullmatch(w):word_rows[w].add(i)
def sig(w):return {w[j:j+5] for j in range(len(w)-4)}
candidates=[w for w,x in word_rows.items() if 2<=len(x)<=6]
keys=set().union(*(sig(w) for w in candidates))
key_rows=collections.defaultdict(set)
for i,r in enumerate(rows):
    t=r['text']
    for k in {t[j:j+5] for j in range(len(t)-4)} & keys:key_rows[k].add(i)
rng=random.Random(20261238);rng.shuffle(candidates)
used_rows=set();used_sig=set();groups=[]
for w in candidates:
    s=sig(w)
    if s&used_sig:continue
    exclude=set().union(*(key_rows[k] for k in s))
    if len(exclude)>60 or exclude&used_rows:continue
    gold=word_rows[w]
    assert gold<=exclude
    groups.append({'target':w,'signatures':sorted(s),'goldRows':sorted(gold),'excludedRows':sorted(exclude),'fold':len(groups)%2})
    used_rows.update(exclude);used_sig.update(s)
    if len(groups)==180:break
assert len(groups)>=80,len(groups)
fit=set().union(*(set(x['goldRows']) for x in groups if x['fold']==0))
held=set().union(*(set(x['goldRows']) for x in groups if x['fold']==1))
assert not fit&held
train=[i for i in range(len(rows)) if i not in used_rows]
# Explicit proof no family-anchor substring in training; all fit and held family anchors absent.
assert all(not ({rows[i]['text'][j:j+5] for j in range(len(rows[i]['text'])-4)}&used_sig) for i in train)
out={'groups':groups,'train':train,'fit':sorted(fit),'held':sorted(held),'excluded':sorted(used_rows)}
Path('partition-private.json').write_text(json.dumps(out,ensure_ascii=False))
summary={'corpusSha256':hashlib.sha256(P.read_bytes()).hexdigest(),'seed':20261238,'allRows':len(rows),'trainRows':len(train),'fitRows':len(fit),'heldRows':len(held),'excludedRows':len(used_rows),'familiesPerFold':[sum(g['fold']==f for g in groups)for f in [0,1]],'uniqueFiveCharSignatures':len(used_sig),'familySignatureOverlapTraining':0,'goldTargetOccurrencesPerFold':[sum(sum(rows[i]['tokens'].count(g['target']) for i in g['goldRows']) for g in groups if g['fold']==f) for f in [0,1]],'partitionSha256':hashlib.sha256(Path('partition-private.json').read_bytes()).hexdigest()}
Path('split-aggregate.json').write_text(json.dumps(summary,indent=2));print(summary)
