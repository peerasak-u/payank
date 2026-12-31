"""Marker-stratified family split from pinned hard-only corpus; no official benchmark access."""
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
        if 5<=len(w)<=14 and thai.fullmatch(w):word_rows[w].add(i)
def sig(w):return {w[j:j+5] for j in range(len(w)-4)}
v={c:(i,j)for i,s in enumerate(['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'])for j,c in enumerate(s)}
def pair(a,b):
    if a not in v or b not in v:return False
    x,p=v[a];y,q=v[b]
    return x==y and (p==4 or p==0 and q<=1 or p==2 and q in [2,3])
learned=re.compile(r'[ฆฌญฎฏฐฑฒณธภศษฬฤฦ์ฺ]|รร|ส[ตถทธน]')
nativeOnset=re.compile(r'^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย)$')
def category(w):
    p=any(pair(a,b) for a,b in zip(w,w[1:]))
    z=bool(learned.search(w)) or any(re.fullmatch('[ก-ฮ]',a) and b in 'รย' and not nativeOnset.fullmatch(a+b) for a,b in zip(w,w[1:]))
    return 'both' if p and z else 'pali-compatible-only' if p else 'learned-marker-only' if z else 'none'
previous=set()
for f in ['../arena-t26-lexical-dropout/partition-private.json','../arena-t28-native-indic/partition-private.json']:
    previous.update(x for g in json.load(open(f))['groups']for x in g['signatures'])
candidates=collections.defaultdict(list)
for w,r in word_rows.items():
    k=category(w)
    if 1<=len(r)<=8 and not sig(w)&previous:candidates[k].append(w)
keys=set().union(*(sig(w)for a in candidates.values()for w in a))
key_rows=collections.defaultdict(set)
for i,r in enumerate(rows):
    t=r['text']
    for k in {t[j:j+5] for j in range(len(t)-4)}&keys:key_rows[k].add(i)
rng=random.Random(20261239);used_rows=set();used_gold=set();used_sig=set();groups=[]
# Rare categories first, without overlap between focal and another family's excluded rows.
def maybe_add(w,kind,fold,matched_group=None):
    s=sig(w);gold=word_rows[w]
    if s&used_sig:return False
    exclude=set().union(*(key_rows[k]for k in s))
    if len(exclude)>100 or exclude&used_gold or gold&used_rows:return False
    groups.append({'target':w,'signatures':sorted(s),'goldRows':sorted(gold),'excludedRows':sorted(exclude),'fold':fold,'orthographicCue':kind,'matchGroup':matched_group})
    used_rows.update(exclude);used_gold.update(gold);used_sig.update(s)
    return True
for kind in sorted((k for k in candidates if k!='none'),key=lambda k:len(candidates[k])):
    words=sorted(candidates[kind]);rng.shuffle(words);n=0
    for w in words:
        if maybe_add(w,kind,n%2):n+=1
        if n==40:break
# A marker-free control on the same fold with exact length and representative
# source when possible; prefer same focal occurrence count.
marker_groups=list(groups); index=collections.defaultdict(list)
for w in candidates['none']:
    src=rows[min(word_rows[w])]['source'];index[len(w),src].append(w)
for values in index.values():values.sort();rng.shuffle(values)
nmatched=0
for j,g in enumerate(marker_groups):
    target=g['target'];src=rows[min(word_rows[target])]['source']
    control=sorted(index[len(target),src],key=lambda w:abs(len(word_rows[w])-len(word_rows[target])))
    for w in control:
        if maybe_add(w,'none',g['fold'],j):
            g['matchGroup']=j;nmatched+=1;break
print('matched-control-families',nmatched)
counts=collections.Counter((g['orthographicCue'],g['fold'])for g in groups)
print('candidates',dict((k,len(a))for k,a in candidates.items()),'selected',counts)
assert len(groups)>=70,len(groups)
fit=set().union(*(set(x['goldRows'])for x in groups if x['fold']==0));held=set().union(*(set(x['goldRows'])for x in groups if x['fold']==1))
assert not fit&held
train=[i for i in range(len(rows))if i not in used_rows]
assert all(not ({rows[i]['text'][j:j+5]for j in range(len(rows[i]['text'])-4)}&used_sig)for i in train)
out={'groups':groups,'train':train,'fit':sorted(fit),'held':sorted(held),'excluded':sorted(used_rows)}
Path('partition-private.json').write_text(json.dumps(out,ensure_ascii=False))
summary={'corpusSha256':hashlib.sha256(P.read_bytes()).hexdigest(),'seed':20261239,'allRows':len(rows),'trainRows':len(train),'fitRows':len(fit),'heldRows':len(held),'excludedRows':len(used_rows),'familiesPerFold':[sum(g['fold']==f for g in groups)for f in [0,1]],'candidateCounts':{k:len(a)for k,a in candidates.items()},'matchedMarkerFreeControlGroups':nmatched,'groupCounts':{k+':'+str(f):v for (k,f),v in counts.items()},'uniqueFiveCharSignatures':len(used_sig),'familySignatureOverlapTraining':0,'familySignatureOverlapPriorT26T28':len(used_sig&previous),'goldTargetOccurrencesPerFold':[sum(sum(rows[i]['tokens'].count(g['target'])for i in g['goldRows'])for g in groups if g['fold']==f)for f in [0,1]],'partitionSha256':hashlib.sha256(Path('partition-private.json').read_bytes()).hexdigest()}
Path('split-aggregate.json').write_text(json.dumps(summary,indent=2));print(summary)
