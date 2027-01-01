"""Training-only raw structural diversity selection, deterministic; no annotations/predictions."""
import collections as C, hashlib, json, pathlib, re, unicodedata as U, math
P=pathlib.Path(__file__).resolve().parent; W=P.parent
H=lambda t:hashlib.sha256(t.encode()).hexdigest()
def norm(t): return re.sub(r'\s+','',U.normalize('NFC',t))
def grams(t): return {t[i:i+5] for i in range(len(t)-4)}
prior=set()
for d in ['payank-t58-label-repair','payank-t59-scaled-repair','payank-t72-broad-reannotation','payank-t77-wiki-focus','payank-t88-nonwiki-quality']:
    prior.update(v['rowIndex'] for v in json.loads((W/d/'raw-map-private.json').read_text()).values())
old={norm(r['text']) for r in map(json.loads,(W/'payank-t93-contrast-growth/clean-train-private.jsonl').read_text().splitlines())}
# Character-class sequence and raw spelling motifs, never word boundaries or dictionary.
rare=set('ฆฌญฎฏฐฑฒณธภฬฤฦศษ')
vowels=set('ะัาำิีึืุูเแโใไๅ')
def shape(c):
    if c in rare:return 'R'
    if 'ก'<=c<='ฮ':return 'C'
    if c in vowels:return 'V'
    if c in '่้๊๋':return 'T'
    if c in '็์ํฺ':return 'M'
    if '๐'<=c<='๙':return 'D'
    if c.isascii() and c.isdigit():return 'd'
    if c.isascii() and c.isalpha():return 'L'
    return 'X'
def features(t):
    t=norm(t); s=''.join(map(shape,t)); f=set()
    for n in (3,4,5):
        f.update('shape:'+s[i:i+n] for i in range(len(s)-n+1) if any(c in s[i:i+n] for c in 'CVR'))
    # Literal character bigrams around rare letters, codas and orthographic marks, not whole-word features.
    for i,c in enumerate(t):
        if c in rare or c in '์็ํฺ' or (c=='ร' and t[i:i+2]=='รร'):
            f.add('mark:'+c)
            if i:f.add('left:'+t[i-1:i+1])
            if i+1<len(t):f.add('right:'+t[i:i+2])
    for i in range(len(s)-1):
        if s[i:i+2] in ('CC','CR','RC','RR'):
            f.add('cluster:'+t[i:i+2])
    if 'L' in s:f.add('mixed:latin')
    if 'D' in s:f.add('mixed:thai-digit')
    if 'd' in s:f.add('mixed:ascii-digit')
    return f
def band(t):return 0 if len(t)<=40 else 1 if len(t)<=79 else 2
counts=C.Counter(); pools=C.defaultdict(list); docs=C.Counter(); priorFeatures=C.Counter()
for t in old:priorFeatures.update(features(t))
seen=set(old)
allowed={'wiki','tatoeba','talpco-weakword','authored-multiregister-v8'}
for i,l in enumerate(open(pathlib.Path(__import__('os').environ['PAYANK_WORKDIR'])/'quality-t23-refine/train.jsonl')):
    r=json.loads(l); t=r['text'];src=r['source'];s=norm(t)
    if i in prior:counts['previous_row']+=1;continue
    if src not in allowed or r.get('qualityReviewed'):counts['source_or_reviewed']+=1;continue
    if not 12<=len(t)<=160 or '|' in t or not any('ก'<=c<='ฮ' for c in t):counts['format']+=1;continue
    if s in seen:counts['exact_normalized']+=1;continue
    seen.add(s); f=features(t);docs.update(f)
    pools[src].append((i,t,s,f,band(t)))
# Exact Jaccard via inverted gram index. Only training text indexed, never evaluation text.
idx=C.defaultdict(list); seq=[]
def add(s):
    g=grams(s); j=len(seq);seq.append(g)
    for v in g:idx[v].append(j)
for s in sorted(old):add(s)
def near(s):
    g=grams(s); hits=C.Counter(j for v in g for j in idx.get(v,()))
    for j,n in hits.items():
        if n/(len(g)+len(seq[j])-n)>=.80:return True
    return False
# Source and length caps. Avoid syntheticNER templates, keep majority non-Wiki.
targets={'wiki':360,'tatoeba':480,'talpco-weakword':180,'authored-multiregister-v8':180}
coverage=C.Counter(); chosen=[]; by=C.Counter(); lengths=C.Counter(); rejected=set(); selected=set()
# Greedy batches with re-ranking after each 10 picks; length-normalized rarity, downweight repeated feature coverage.
def score(r):
    i,t,s,f,b=r
    if not f:return -1
    return sum((1/math.sqrt(1+docs[k]))*(1/math.sqrt(1+priorFeatures[k]))/(1+coverage[k])**.65 for k in f)/len(f)**.50 + .08*(b==2)
for src,quota in targets.items():
    pool=pools[src]; limit={0:quota,1:quota,2:quota}
    while by[src]<quota:
        ranked=sorted((r for r in pool if r[0] not in selected and r[0] not in rejected),key=lambda r:(-score(r),H('T98:'+r[2])))
        picked=0
        for r in ranked:
            i,t,s,f,b=r
            if near(s):rejected.add(i);continue
            chosen.append((r,src));selected.add(i);coverage.update(f);add(s);by[src]+=1;lengths[b]+=1;picked+=1
            if picked==10 or by[src]>=quota:break
        if not picked:break
chosen.sort(key=lambda v:H('T98-order:'+v[0][2]))
mapping={};raw=[]
for j,((i,t,s,f,b),src) in enumerate(chosen,1):
    k=f'D{j:04d}';mapping[k]={'rowIndex':i,'source':src,'arm':'structural-diversity','lengthBand':b,'textSha256':H(t)};raw.append({'reviewId':k,'text':t})
assert len({norm(r['text']) for r in raw})==len(raw)
assert not old.intersection(norm(r['text']) for r in raw)
assert all(v['rowIndex'] not in prior for v in mapping.values())
assert len({v['rowIndex'] for v in mapping.values()})==len(raw)
assert all(by[s]<=targets[s] for s in by)
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in raw[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False))
texts=[r['text'] for r in raw]
report={'scope':'Training-only raw text from legacy train and current v9 own train; selection by raw shape/length/character motif rarity; no label, model, benchmark, or evaluation access; 5gram Jaccard >=0.80 against v9 and selected rows excluded; NFC + whitespace-stripped exact duplicates excluded; no dictionary; syntheticNER and reviewed rows excluded. Near paraphrases not guaranteed absent.', 'rows':len(raw),'source':dict(by),'sourceTargets':targets,'eligibleSource':{k:len(v) for k,v in pools.items()},'lengthBand':dict(lengths),'chars':sum(map(len,texts)),'mixedLatin':sum(bool(re.search('[A-Za-z]',t)) for t in texts),'asciiDigit':sum(bool(re.search('[0-9]',t)) for t in texts),'thaiDigit':sum(bool(re.search('[๐-๙]',t)) for t in texts),'roro':sum('รร'in t for t in texts),'ru':sum('ฤ'in t for t in texts),'karan':sum('์'in t for t in texts),'rareConsonant':sum(bool(set(t)&rare) for t in texts),'featureCoverage':len(coverage),'newToV9Features':sum(k not in priorFeatures for k in coverage),'exclusions':dict(counts),'priorRowIndices':len(prior),'nearRejected':len(rejected),'groups':[len(raw[i::6]) for i in range(6)],'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
