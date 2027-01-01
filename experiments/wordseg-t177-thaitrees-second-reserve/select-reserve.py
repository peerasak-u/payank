"""Freeze fresh multi-domain evaluation-only raw excerpts; all labels blind own reviews later."""
import pathlib,json,hashlib,collections as C,re,unicodedata,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
H=lambda s:hashlib.sha256(s.encode()).hexdigest();norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));G=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
f=P/'raw-pool-private.jsonl';a=json.load(open(P/'fetch-aggregate.json'));assert hashlib.sha256(f.read_bytes()).hexdigest()==a['poolSHA256'];rs=[json.loads(l)for l in f.open()];assert len(rs)==a['candidates']
s=[norm(r['text'])for r in rs];g=list(map(G,s));ix=C.defaultdict(list)
for i,x in enumerate(g):
 for k in x:ix[k].append(i)
bad={};refs=C.Counter()
def near(s,g,q,h,n):
 u=len(g|h);mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
def scan(t,source):
 q=norm(t);h=G(q);refs[source]+=1
 for i,n in C.Counter(i for k in h for i in ix.get(k,())if i not in bad).items():
  if near(s[i],g[i],q,h,n):bad[i]=source
 if len(q)<5:
  for i,t in enumerate(s):
   if t==q:bad.setdefault(i,source)
for l in (W/'payank-t121-active-growth/clean-train-private.jsonl').open():scan(json.loads(l)['text'],'v13')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 for l in (W/d/'dataset-final-private.jsonl').open():scan(json.loads(l)['text'],'historic')
 for p in (W/d).glob('raw-batch-*.jsonl'):
  for l in p.open():
   r=json.loads(l)
   if 'text'in r:scan(r['text'],'historic')
 p=W/d/'raw-map-private.json'
 if p.exists():
  for r in json.loads(p.read_text()).values():
   if 'text'in r:scan(r['text'],'historic')
for d in ['payank-t155-guideline-data','payank-t157-natural-train','payank-t164-social-raw']:
 for r in json.loads((W/d/'raw-map-private.json').read_text()).values():scan(r['text'],'current')
for l in (R/'t18-repair-data/dev.jsonl').open():scan(json.loads(l)['text'],'historic-dev')
prior={}
for k in [58,59,72,77,88,98,116,143]:
 d=next(x for x in W.glob('payank-t'+str(k)+'-*')if x.is_dir()and(x/'raw-map-private.json').exists())
 for r in json.loads((d/'raw-map-private.json').read_text()).values():prior.setdefault(r['rowIndex'],set()).add(r.get('textSha256'))
src=R/'quality-t23-refine/train.jsonl';assert hashlib.sha256(src.read_bytes()).hexdigest()==json.loads((W/'payank-t163-raw-independence/aggregate.json').read_text())['sourceSHA256']
found=0
for i,l in enumerate(src.open()):
 if i not in prior:continue
 t=json.loads(l)['text'];assert prior[i]<=set([None,H(t)]);scan(t,'historical-index');found+=1
assert found==len(prior)
reg=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for res in reg['reserves']:
 p=W/res['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==res['sha256']
 for r in json.loads(p.read_text()).values():scan(r['text'],'reserve-'+res['id'])
p=W/'payank-t159-wisesight-human-reserve/source-private.label';assert hashlib.sha256(p.read_bytes()).hexdigest()=='0d3f8f9958bbee6f9fcc9637fc41ca509ff0d42f1f204e7baaf633c1d2390f90'
for l in p.read_text().splitlines():scan(l.replace('|',''),'all-wisesight1000-raw')
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 for l in (R/'verification/benchmark/data'/f'{k}.jsonl').open():scan(json.loads(l)['text'],'official-raw')
assert refs['official-raw']==40073
sel=[];seen=[];counts=C.Counter()
for domain in ['news','wikipedia','spoken','social_media']:
 ix2=sorted([i for i,r in enumerate(rs)if r['source']==domain and i not in bad],key=lambda i:H('T177-frozen:'+rs[i]['rawSha256']))
 for i in ix2:
  if counts[domain]>=150:break
  if any(near(s[i],g[i],q,h,len(g[i]&h))for q,h in seen):bad[i]='within-near';continue
  seen.append((s[i],g[i]));r=dict(rs[i]);r['partition']='held';sel.append(r);counts[domain]+=1
assert len({r['family']for r in sel})==len(sel);priorFamilies={json.loads(l)['family']for l in (W/'payank-t172-thaitrees-reserve/raw-pool-private.jsonl').open()};assert not {r['family']for r in sel}&priorFamilies
sel.sort(key=lambda r:H('T177-review:'+r['rawSha256']));m={};batches=[[]for _ in range(12)]
for i,r in enumerate(sel):
 k=f'D{i+1:04d}';m[k]=r;batches[i%12].append({'reviewId':k,'text':r['text']})
for i,v in enumerate(batches,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in v))
(P/'raw-map-private.json').write_text(json.dumps(m,ensure_ascii=False))
out={'scope':'Frozen evaluation-only ThaiTrees raw text excerpts, equal 150 per four domains at most. Independent of current training by exact/near checks against all previous train/fit/held raw maps, legacy source indices, current T164, registered reserves, all 993 Wisesight-1000 and official raw. No word labels or model predictions used for selection. One excerpt per source doc. All raw permanently excluded from training.','candidates':len(rs),'rows':len(m),'byDomain':dict(counts),'exclusions':dict(C.Counter(bad.values())),'references':dict(refs),'batchSizes':list(map(len,batches)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
