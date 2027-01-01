"""Original authored rows only. Read prior+official raw text only for exclusion, never labels or scoring.
Freeze family partition before any blind review. Authors cannot review own batch."""
import json,hashlib,pathlib,collections,re,unicodedata,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'))
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
hashs=lambda s:hashlib.sha256(s.encode()).hexdigest()
grams=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
auth=['prefix','compound','loan','mixed']
rows=[]; families={}
for a in auth:
 rs=[json.loads(l)for l in (P/f'author-{a}-private.jsonl').read_text().splitlines()];assert len(rs)==100
 g=collections.defaultdict(list)
 for r in rs:
  assert r['text']==''.join(r['shortTokens'])==''.join(r['longTokens'])
  assert all(r[k] for k in ['familyId','text','category','reason'])
  g[str(r['familyId'])].append(r)
 assert len(g)==25 and set(map(len,g.values()))=={4}
 keys=sorted(g,key=lambda f:hashs('T155-frozen-family-v1:'+a+':'+f));held=set(keys[:5])
 for f in keys:
  family=a+':'+f
  for r in g[f]:rows.append(dict(r,author=a,family=family,partition='held'if f in held else 'train'))
index=collections.defaultdict(list);seq=[norm(r['text'])for r in rows];gs=list(map(grams,seq))
for i,g in enumerate(gs):
 for x in g:index[x].append(i)
drops={}
def compare(ref,source):
 q=norm(ref);g=grams(q)
 if not q:return
 hits=collections.Counter(i for x in g for i in index.get(x,()) if i not in drops)
 for i,n in hits.items():
  s=seq[i];h=gs[i];u=len(g|h)
  reason=None
  if s==q:reason='exact'
  elif min(len(s),len(q))>=12 and (s in q or q in s):reason='containment'
  elif u and n/u>=.80:reason='near_jaccard'
  elif min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.6:reason='near_containment'
  if reason:drops[i]=(source,reason)
refs=collections.Counter()
def scan(text,source):refs[source]+=1;compare(text,source)
for l in (W/'payank-t121-active-growth/clean-train-private.jsonl').open():
 scan(json.loads(l)['text'],'v13-train')
# Scan all designated prior fit/held raw maps, even previously quarantined.
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 p=W/d/'raw-map-private.json'
 if p.exists():
  for r in json.loads(p.read_text()).values():
   if 'text' in r:scan(r['text'],'prior-raw')
 for l in (W/d/'dataset-final-private.jsonl').open():scan(json.loads(l)['text'],'prior-raw')
 for p in (W/d).glob('raw-batch-*.jsonl'):
  for l in p.open():
   r=json.loads(l)
   if 'text' in r:scan(r['text'],'prior-raw')
for l in (R/'t18-repair-data/dev.jsonl').open():scan(json.loads(l)['text'],'prior-dev')
registry=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for res in registry['reserves']:
 p=W/res['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==res['sha256']
 for r in json.loads(p.read_text()).values():scan(r['text'],'reserve-'+res['id'])
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 for l in (R/'verification/benchmark/data'/f'{k}.jsonl').open():scan(json.loads(l)['text'],'official-raw')
assert refs['official-raw']==40073
# Within new data: no exact duplicates at all; no near across families. Keep true contrast variants within a family.
seen={}
for i,s in enumerate(seq):
 if i in drops:continue
 if s in seen:drops[i]=('new','exact');continue
 seen[s]=i
 g=gs[i];hits=collections.Counter(j for x in g for j in index[x] if j<i and j not in drops)
 for j,n in hits.items():
  if rows[i]['family']==rows[j]['family']:continue
  q=seq[j];h=gs[j];u=len(g|h)
  if (min(len(s),len(q))>=12 and (s in q or q in s))or(u and n/u>=.8)or(min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.6):drops[i]=('new','near-cross-family');break
final=[r for i,r in enumerate(rows)if i not in drops]
mapping={};counts=collections.Counter()
for a in auth:
 arr=[r for r in final if r['author']==a];arr.sort(key=lambda r:hashs('T155-blind-v1:'+r['text']))
 for j,r in enumerate(arr):
  key=a[:2].upper()+f'{j+1:03d}';mapping[key]=r;counts[(a,r['partition'])]+=1
 (P/f'raw-{a}.jsonl').write_text(''.join(json.dumps({'reviewId':key,'text':r['text']},ensure_ascii=False)+'\n'for key,r in mapping.items()if r['author']==a))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False))
(P/'excluded-private.json').write_text(json.dumps({i:v for i,v in drops.items()}))
out={'scope':'Original text families, frozen 80% train/20% held before blind review. Official raw read solely for exclusion, no labels accessed. No reserve or prior text used for authorship. Held family raw permanently excluded from future training. Raw maps/labels remain private.','inputRows':len(rows),'acceptedRaw':len(final),'exclusions':dict(collections.Counter(':'.join(v)for v in drops.values())),'referenceCounts':dict(refs),'partitions':{':'.join(k):v for k,v in counts.items()},'families':dict(collections.Counter(part for part in dict((r['family'],r['partition'])for r in final).values())),'mapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'prepare-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
