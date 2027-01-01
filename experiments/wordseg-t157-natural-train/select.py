"""Raw-only natural-source training candidate selection with frozen quotas, no model scores or inherited labels."""
import collections as C,hashlib,json,pathlib,re,unicodedata,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'))
H=lambda t:hashlib.sha256(t.encode()).hexdigest()
norm=lambda t:re.sub(r'\s+','',unicodedata.normalize('NFC',t))
grams=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
def band(t):return '12-40'if len(t)<=40 else '41-79'if len(t)<=79 else '80-180'
prior=set()
for k in (58,59,72,77,88,98,116,143):
 d=next(x for x in W.glob('payank-t'+str(k)+'-*') if x.is_dir() and (x/'raw-map-private.json').exists());prior.update(v['rowIndex'] for v in json.loads((d/'raw-map-private.json').read_text()).values())
old={norm(r['text'])for r in map(json.loads,(W/'payank-t121-active-growth/clean-train-private.jsonl').read_text().splitlines())}
for k in (84,92,99,109,155):
 d=next(x for x in W.glob('payank-t'+str(k)+'-*') if x.is_dir() and (x/'raw-map-private.json').exists());old.update(norm(v['text'])for v in json.loads((d/'raw-map-private.json').read_text()).values())
registry=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for r in registry['reserves']:
 p=W/r['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256'];old.update(norm(v['text'])for v in json.loads(p.read_text()).values())
for line in (R/'t18-repair-data/dev.jsonl').open():old.add(norm(json.loads(line)['text']))
pool=C.defaultdict(list);excluded=C.Counter();allowed={'wiki','tatoeba','authored-multiregister-v8'}
for i,l in enumerate((R/'quality-t23-refine/train.jsonl').open()):
 r=json.loads(l);t=r['text'];src=r['source'];s=norm(t)
 if i in prior or r.get('qualityReviewed'):old.add(s);excluded['prior_or_reviewed']+=1;continue
 if src not in allowed:continue
 if not 12<=len(t)<=180 or '|'in t or not re.search('[ก-ฮ]',t)or len(s)<10:continue
 pool[src,band(t)].append((i,t,s))
ix=C.defaultdict(list);seq=[]
def add(s):
 g=grams(s);j=len(seq);seq.append((s,g))
 for v in g:ix[v].append(j)
for s in sorted(old):add(s)
def near(s):
 g=grams(s);hits=C.Counter(j for v in g for j in ix.get(v,()))
 for j,n in hits.items():
  q,h=seq[j];den=len(g)+len(h)-n
  if s==q or(min(len(s),len(q))>=12 and (s in q or q in s)):return True
  if den and n/den>=.80:return True
  if min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.60:return True
 return False
desired={'wiki':[90,160,250],'tatoeba':[220,110,20],'authored-multiregister-v8':[20,80,50]}
bands=['12-40','41-79','80-180']
for k,arr in pool.items():arr.sort(key=lambda r:H('T157-natural-v1:'+str(r[0])+':'+r[2]))
chosen=[];counts=C.Counter();seen=set()
# Oversample 1.5x independently before raw-only official exclusion; cross-candidate near duplicate gate.
for src,qs in desired.items():
 for b,target in zip(bands,qs):
  n=0
  for i,t,s in pool[src,b]:
   if s in old or s in seen or near(s):excluded['near_old_or_selected']+=1;continue
   seen.add(s);add(s);chosen.append((i,t,s,src,b));n+=1
   if n>=round(target*1.5):break
# Compare raw official only for overlap; no labels or model predictions are consumed.
jx=C.defaultdict(list);cg=[grams(r[2])for r in chosen]
for i,g in enumerate(cg):
 for v in g:jx[v].append(i)
bad=set();nref=0
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 for l in (R/'verification/benchmark/data'/f'{k}.jsonl').open():
  q=norm(json.loads(l)['text']);h=grams(q);nref+=1
  hits=C.Counter(i for v in h for i in jx.get(v,())if i not in bad)
  for i,n in hits.items():
   s=chosen[i][2];g=cg[i];u=len(g|h)
   if s==q or(min(len(s),len(q))>=12 and (s in q or q in s))or(u and n/u>=.8)or(min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.6):bad.add(i)
assert nref==40073
selected=[];used=set()
for i,(idx,t,s,src,b)in enumerate(chosen):
 if i in bad:continue
 target=desired[src][bands.index(b)]
 if counts[src,b]>=target:continue
 selected.append({'id':'T157:'+str(idx),'rowIndex':idx,'family':'T157:'+str(idx),'text':t,'partition':'train','source':src,'category':b,'textSha256':H(t)});counts[src,b]+=1;used.add(i)
# Fill within same source if a length band is exhausted; only then global backfill, preserving natural diversity.
for src,qs in desired.items():
 for i,(idx,t,s,z,b)in enumerate(chosen):
  if sum(counts[src,k]for k in bands)>=sum(qs):break
  if z!=src or i in bad or i in used:continue
  selected.append({'id':'T157:'+str(idx),'rowIndex':idx,'family':'T157:'+str(idx),'text':t,'partition':'train','source':src,'category':b,'textSha256':H(t)});counts[src,b]+=1;used.add(i)
for i,(idx,t,s,src,b)in enumerate(chosen):
 if len(selected)>=1000:break
 if i in bad or i in used:continue
 selected.append({'id':'T157:'+str(idx),'rowIndex':idx,'family':'T157:'+str(idx),'text':t,'partition':'train','source':src,'category':b,'textSha256':H(t)});counts[src,b]+=1;used.add(i)
assert len(selected)==len({r['rowIndex']for r in selected}) and not {r['rowIndex']for r in selected}&prior and len(selected)<=1000
selected.sort(key=lambda r:H('T157-blind-v1:'+r['textSha256']));mapping={};groups=[[]for _ in range(12)]
for i,r in enumerate(selected):
 key=f'N{i+1:04d}';mapping[key]=r;groups[i%12].append({'reviewId':key,'text':r['text']})
for i,g in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in g))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False))
out={'scope':'Frozen train-only raw selection from existing permitted sources; no inherited labels or model scores. Official raw only for exclusion. All registered reserves and v13/earlier reviewed/near duplicates excluded. No new held in this selection. 12 blind batches.','rows':len(selected),'bySourceBand':{':'.join(k):v for k,v in counts.items()},'candidateBeforeOfficialExclusion':len(chosen),'officialRawExclusion':len(bad),'officialRowsChecked':nref,'priorIndexed':len(old),'excluded':dict(excluded),'batchSizes':list(map(len,groups)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
