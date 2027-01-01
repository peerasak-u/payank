"""Frozen raw-only validation reserve. Do not ever train on these raw rows."""
import collections as C,hashlib,json,pathlib,re,unicodedata,random
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path('<PAYANK_WORKDIR>/quality-t23-refine/train.jsonl')
H=lambda t:hashlib.sha256(t.encode()).hexdigest()
norm=lambda t:re.sub(r'\s+','',unicodedata.normalize('NFC',t))
grams=lambda t:{t[i:i+5]for i in range(len(t)-4)}
def band(t):return '12-40' if len(t)<=40 else '41-79' if len(t)<=79 else '80-180'
prior=set()
for k in (58,59,72,77,88,98,116):
 d=next(W.glob('payank-t'+str(k)+'-*'))
 prior.update(v['rowIndex'] for v in json.loads((d/'raw-map-private.json').read_text()).values())
old={norm(r['text'])for r in map(json.loads,(W/'payank-t121-active-growth/clean-train-private.jsonl').read_text().splitlines())}
baseN=len(old)
for k in (84,92,99,109):
 d=next(W.glob('payank-t'+str(k)+'-*'))
 old.update(norm(v['text'])for v in json.loads((d/'raw-map-private.json').read_text()).values())
mapN=len(old)-baseN
# Also exclude near duplicates to previous raw-selected indices (even if not accepted).
pool=C.defaultdict(list);excluded=C.Counter();seen=set()
allowed={'wiki','tatoeba','talpco-weakword','authored-multiregister-v8','syntheticNER'}
for i,l in enumerate(R.open()):
 r=json.loads(l);t=r['text'];src=r['source'];s=norm(t)
 if i in prior:old.add(s);excluded['prior_row_index']+=1;continue
 if r.get('qualityReviewed'):old.add(s);excluded['previously_reviewed']+=1;continue
 if src not in allowed:excluded['other_source']+=1;continue
 if not 12<=len(t)<=180 or '|'in t or not re.search('[ก-ฮ]',t)or len(s)<10:excluded['format_or_short']+=1;continue
 pool[src,band(t)].append((i,t,s))
# No labels/model scores. Random seed frozen. Dedup against v13, earlier original reserves and earlier reviewed/selected raw.
ix=C.defaultdict(list);seq=[]
def add(s):
 g=grams(s);j=len(seq);seq.append(g)
 for v in g:ix[v].append(j)
for s in sorted(old):add(s)
def near(s):
 g=grams(s);hits=C.Counter(j for v in g for j in ix.get(v,()))
 for j,n in hits.items():
  q=seq[j];den=len(g)+len(q)-n
  if den and n/den>=.80:return True
  if min(len(g),len(q))>=12 and n/min(len(g),len(q))>=.95 and min(len(g),len(q))/max(len(g),len(q))>=.60:return True
 return False
for key in pool:
 pool[key].sort(key=lambda r:H('T143-raw-random-seed-v1:'+str(r[0])+':'+r[2]))
# Quotas in equal fit/sentinel pairs per stratum; use deterministic backfill without outcome labels.
# Natural sources dominate; authored/synthetic retained for defined coverage. TALPCo may be exhausted.
targets={'wiki':270,'tatoeba':290,'talpco-weakword':30,'authored-multiregister-v8':160,'syntheticNER':50}
desired={'wiki':[60,90,120],'tatoeba':[216,64,10],'talpco-weakword':[26,4,0],'authored-multiregister-v8':[20,90,50],'syntheticNER':[24,20,6]}
bands=['12-40','41-79','80-180'];eligible={k+':'+b:len(v)for(k,b),v in pool.items()}
taken=C.Counter();selected=[];cursor=C.Counter();pairIndex=0
def get(src,b):
 key=(src,b);a=pool[key]
 while cursor[key]<len(a):
  i,t,s=a[cursor[key]];cursor[key]+=1
  if s in old or s in seen:excluded['exact_normalized']+=1;continue
  if near(s):excluded['near_raw']+=1;continue
  # Tentatively register immediately, including incomplete final pair; conservative rejection.
  seen.add(s);add(s);return (i,t,s)
 return None
def pair(src,b):
 global pairIndex
 a=get(src,b)
 if a is None:return False
 z=get(src,b)
 if z is None:excluded['unpaired']+=1;return False
 pairIndex+=1;ls=[a,z]
 if int(H('T143-partition-v1:'+str(pairIndex))[:2],16)&1:ls.reverse()
 for part,(i,t,s) in zip(('fit','held'),ls):
  selected.append({'id':'T143:'+str(i),'rowIndex':i,'family':'T143:'+str(i),'partition':part,'source':src,'domain':src,'category':b,'lengthBand':b,'text':t,'textSha256':H(t)})
 taken[src,b]+=2;return True
for src in targets:
 for b,k in zip(bands,desired[src]):
  for _ in range(k//2):
   if not pair(src,b):break
 # Backfill source from available length bins; pair preserved.
 while sum(taken[src,b]for b in bands)<targets[src]:
  if not any(pair(src,b)for b in bands):break
# TALPCo deficit replacement in natural source strata, not synthetic.
while len(selected)<800:
 if not any(pair(src,b) for src in ('tatoeba','wiki','authored-multiregister-v8') for b in ('41-79','80-180','12-40')):break
assert len(selected)<=800 and len(selected)%2==0
assert len({r['rowIndex']for r in selected})==len(selected)
assert not {r['rowIndex']for r in selected}&prior
assert not {norm(r['text'])for r in selected}&old
strata=C.Counter((r['source'],r['lengthBand'],r['partition'])for r in selected)
assert all(strata[s,b,'fit']==strata[s,b,'held'] for s in targets for b in bands)
selected.sort(key=lambda r:H('T143-blind-order-v1:'+r['textSha256']))
mapping={};groups=[[]for _ in range(6)]
for i,r in enumerate(selected):
 k=f'R{i+1:04d}';mapping[k]=r;groups[i%6].append({'reviewId':k,'text':r['text']})
for i,rs in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rs))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False))
partition=C.Counter(r['partition']for r in selected)
o={'scope':'Raw-only seeded random source/length-stratified paired fit (dev) and held (sentinel) reserve; frozen before annotation. Never train on these rows or raw near duplicates. v13 clean train, all prior row indices T58/59/72/77/88/98/116, original raw maps T84/T92/T99/T109, and reviewed legacy rows excluded. NFC whitespace-stripped exact, Jaccard >=.80 or near-containment .95 with length ratio >=.60 and >=12 distinct grams. Raw similarity cannot guarantee paraphrase/family exclusion. Legacy mixed models may have seen these legacy raw rows, so reserve is valid for clean candidates only. No label/model predictions/benchmark access.','rows':len(selected),'partition':dict(partition),'sources':dict(C.Counter(r['source']for r in selected)),'lengthBands':dict(C.Counter(r['lengthBand']for r in selected)),'sourceLengthPartition':{'|'.join(k):v for k,v in sorted(strata.items())},'eligibleBeforeNear':eligible,'exclusions':dict(excluded),'priorRowIndices':len(prior),'v13UniqueNormalized':baseN,'priorOriginalMapAdditionalNormalized':mapN,'dedupeReferenceNormalized':len(old),'groups':[len(g)for g in groups],'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(json.dumps(o,indent=2))
