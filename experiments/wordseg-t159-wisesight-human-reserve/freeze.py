"""Freeze human-annotated Wisesight-1000 reserve, only independent raw rows.
Never train or tune on any labels in this file. No model predictions or scores consumed."""
import hashlib,json,pathlib,collections,re,unicodedata,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'));f=P/'source-private.label'
assert hashlib.sha256(f.read_bytes()).hexdigest()=='0d3f8f9958bbee6f9fcc9637fc41ca509ff0d42f1f204e7baaf633c1d2390f90'
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
grams=lambda s:{s[i:i+5]for i in range(max(0,len(s)-4))}
rows=[]
for i,l in enumerate(f.read_text().splitlines()):
 ts=[t for t in l.split('|')if t];t=''.join(ts)
 if t.strip():rows.append((i,t,ts,norm(t)))
assert len(rows)==993
gc=[grams(r[3])for r in rows];index=collections.defaultdict(list)
for i,g in enumerate(gc):
 for x in g:index[x].append(i)
bad={};counts=collections.Counter()
def scan(t,source):
 q=norm(t);h=grams(q);counts[source]+=1
 for i,n in collections.Counter(i for v in h for i in index.get(v,())if i not in bad).items():
  s=rows[i][3];g=gc[i];u=len(g|h)
  if s==q or(min(len(s),len(q))>=12 and (s in q or q in s))or(u and n/u>=.80)or(min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.6):bad[i]=source
 # Handle exact normalized rows shorter than five characters, even no grams.
 if len(q)<5:
  for i,r in enumerate(rows):
   if r[3]==q:bad.setdefault(i,source)
for l in (W/'payank-t121-active-growth/clean-train-private.jsonl').open():scan(json.loads(l)['text'],'v13')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 p=W/d/'raw-map-private.json'
 if p.exists():
  for r in json.loads(p.read_text()).values():
   if 'text'in r:scan(r['text'],'prior')
 for l in (W/d/'dataset-final-private.jsonl').open():scan(json.loads(l)['text'],'prior')
 for p in (W/d).glob('raw-batch-*.jsonl'):
  for l in p.open():
   r=json.loads(l)
   if 'text'in r:scan(r['text'],'prior')
for k in [58,59,72,77,88,98,116,155,157]:
 d=next(x for x in W.glob('payank-t'+str(k)+'-*')if x.is_dir()and(x/'raw-map-private.json').exists())
 for r in json.loads((d/'raw-map-private.json').read_text()).values():
  if 'text'in r:scan(r['text'],'prior-or-current')
for l in (R/'t18-repair-data/dev.jsonl').open():scan(json.loads(l)['text'],'prior-dev')
reg=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for r in reg['reserves']:
 if r['id']=='T159':raise RuntimeError('already reserved; do not rerun freeze in place')
 p=W/r['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 for item in json.loads(p.read_text()).values():scan(item['text'],'reserve-'+r['id'])
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 for l in (R/'verification/benchmark/data'/f'{k}.jsonl').open():scan(json.loads(l)['text'],'official-raw')
assert counts['official-raw']==40073
seen=set();keep=[]
for i,(idx,t,ts,s)in enumerate(rows):
 if i in bad:continue
 if s in seen:bad[i]='within-exact';continue
 seen.add(s);g=gc[i];hits=collections.Counter(j for x in g for j in index[x]if j<i and j not in bad)
 if any((len(g|gc[j]) and n/len(g|gc[j])>=.80)or(min(len(s),len(rows[j][3]))>=12 and(s in rows[j][3]or rows[j][3]in s))for j,n in hits.items()):bad[i]='within-near';continue
 keep.append({'id':'WS1000:'+str(idx),'text':t,'tokens':ts,'family':'WS1000:'+str(idx),'partition':'held','source':'wisesight1000'})
(P/'held-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in keep))
m={r['id']:{'text':r['text'],'family':r['family'],'partition':'held'}for r in keep};(P/'held-raw-map-private.json').write_text(json.dumps(m,ensure_ascii=False))
out={'scope':'Independent-of-current-train human annotation external domain holdout. Remove official raw overlaps, prior train/dev/held/reserve/current T157 overlaps and within-corpus duplicates. No model scores, no data use for training. Not proof of independence from all legacy models or external-model training. Never publish raw or labels.','source':'https://github.com/PyThaiNLP/wisesight-sentiment/tree/v1.1/word-tokenization','doi':'10.5281/zenodo.3457446','sourceRows':len(rows),'keptRows':len(keep),'excluded':dict(collections.Counter(bad.values())),'references':dict(counts),'heldSHA256':hashlib.sha256((P/'held-private.jsonl').read_bytes()).hexdigest(),'mapSHA256':hashlib.sha256((P/'held-raw-map-private.json').read_bytes()).hexdigest()}
(P/'freeze-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
