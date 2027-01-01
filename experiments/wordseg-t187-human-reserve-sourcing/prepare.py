"""Wongnai domain-specific human-judge evaluation-only raw freeze.
No label parsing: strip only the publisher's pipe boundary separators in an isolated extractor.
Never print or export original segmented source. No predictions consulted.
"""
import pathlib,json,hashlib,collections as C,re,unicodedata,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
G=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
source=P/'judges-sealed-private.txt'; b=source.read_bytes()
assert hashlib.sha256(b).hexdigest()=='26ba01df42b4e315235eb58ffbef332ac2b96d2122a411c2d5934e82321ec7df'
rs=[{'id':f'WQ{i+1:05}','sourceLine0':i,'text':l.replace('|','')} for i,l in enumerate(b.decode('utf-8-sig').splitlines())]
assert len(rs)==9932
# Frozen raw-only eligibility independent of token count and all predictions.
rs0=len(rs);excl=C.Counter();keep=[]
for r in rs:
 s=norm(r['text'])
 if not 5<=len(s)<=180 or not re.search('[ก-ฮ]',s):excl['raw-format-or-short']+=1;continue
 keep.append(r)
rs=keep
s=[norm(r['text'])for r in rs]; g=list(map(G,s)); ix=C.defaultdict(list);exact=C.defaultdict(list)
for i,x in enumerate(g):
 exact[s[i]].append(i)
 for k in x:ix[k].append(i)
bad={};refs=C.Counter();refHashes={};sources=C.Counter()
def near(s,g,q,h,n):
 u=len(g|h);mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
def scan(t,source):
 q=norm(t);h=G(q);refs[source]+=1
 for i in exact.get(q,[]): bad.setdefault(i,source)
 for i,n in C.Counter(i for k in h for i in ix.get(k,())if i not in bad).items():
  if near(s[i],g[i],q,h,n):bad[i]=source
def scanfile(p,source):
 p=pathlib.Path(p)
 if not p.exists():raise FileNotFoundError(p)
 refHashes[str(p.relative_to(W)) if p.is_relative_to(W) else str(p)]=hashlib.sha256(p.read_bytes()).hexdigest()
 for l in p.open():
  r=json.loads(l)
  if 'text' in r:scan(r['text'],source)
def scanmap(p,source):
 p=pathlib.Path(p);refHashes[str(p.relative_to(W))]=hashlib.sha256(p.read_bytes()).hexdigest()
 for r in json.loads(p.read_text()).values():
  if 'text' in r:scan(r['text'],source)
scanfile(W/'payank-t121-active-growth/clean-train-private.jsonl','v13')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 scanfile(W/d/'dataset-final-private.jsonl','historic')
 for p in (W/d).glob('raw-batch-*.jsonl'):scanfile(p,'historic')
 p=W/d/'raw-map-private.json'
 if p.exists():scanmap(p,'historic')
for d in ['payank-t155-guideline-data','payank-t157-natural-train','payank-t164-social-raw']:
 scanmap(W/d/'raw-map-private.json','current')
scanfile(R/'t18-repair-data/dev.jsonl','historic-dev')
# entire prior broad legacy corpus, stronger than just historically selected row index subset.
src=R/'quality-t23-refine/train.jsonl'
assert hashlib.sha256(src.read_bytes()).hexdigest()==json.loads((W/'payank-t163-raw-independence/aggregate.json').read_text())['sourceSHA256']
scanfile(src,'entire-historical-legacy-train')
# Historical selected row index consistency metadata verification, no new label content.
prior={}
for k in [58,59,72,77,88,98,116,143]:
 d=next(x for x in W.glob('payank-t'+str(k)+'-*')if x.is_dir()and(x/'raw-map-private.json').exists())
 for r in json.loads((d/'raw-map-private.json').read_text()).values():prior.setdefault(r['rowIndex'],set()).add(r.get('textSha256'))
found=0
for i,l in enumerate(src.open()):
 if i not in prior:continue
 t=json.loads(l)['text'];assert prior[i]<=set([None,H(t)]);found+=1
assert found==len(prior)
reg=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for res in reg['reserves']:
 p=W/res['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==res['sha256']
 scanmap(p,'reserve-'+res['id'])
p=W/'payank-t159-wisesight-human-reserve/source-private.label';assert hashlib.sha256(p.read_bytes()).hexdigest()=='0d3f8f9958bbee6f9fcc9637fc41ca509ff0d42f1f204e7baaf633c1d2390f90'
for l in p.read_text().splitlines():scan(l.replace('|',''),'all-wisesight1000-raw')
refHashes[str(p.relative_to(W))]=hashlib.sha256(p.read_bytes()).hexdigest()
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:scanfile(R/'verification/benchmark/data'/f'{k}.jsonl','official-raw')
assert refs['official-raw']==40073
# New training source T186 was in progress when freeze prepared: include every available raw map, raw batch and train file;
# if it is later expanded re-run raw-only overlap check *before* prospective evaluation, without re-picking selection.
recent=W/'payank-t186-new-natural'
for p in sorted(recent.glob('*raw-map-private.json')):scanmap(p,'T186-available-raw')
for p in sorted(recent.glob('raw-batch-*.jsonl')):scanfile(p,'T186-available-raw')
for p in sorted(recent.glob('*train*private.jsonl')):scanfile(p,'T186-available-raw')
# Choose one representative per exact/near duplicate family in deterministic hash order.
order=sorted(range(len(rs)),key=lambda i:H('T187-wongnai-blind-v1:'+rs[i]['id']+':'+rs[i]['text']))
sel=[];seenix=C.defaultdict(list);seenexact=set();seen=[]
for i in order:
 if i in bad:continue
 if s[i] in seenexact or any(near(s[i],g[i],q,h,n) for j,n in C.Counter(j for k in g[i] for j in seenix.get(k,())).items() for q,h in [seen[j]]):bad[i]='within-near';continue
 j=len(seen);seen.append((s[i],g[i]));seenexact.add(s[i])
 for k in g[i]:seenix[k].append(j)
 sel.append(rs[i])
sel.sort(key=lambda r:r['sourceLine0'])
# Every retained query is an independent UGC query (no document IDs in source); within-near family collapsed.
# Entire corpus/source remains permanently held; no fit. Source line index immutable.
m={r['id']:{'text':r['text'],'family':'wongnai-judge-query:'+r['id'],'partition':'held','sourceLine0':r['sourceLine0'],'textSha256':H(r['text'])} for r in sel}
(P/'eligible-raw-map-private.json').write_text(json.dumps(m,ensure_ascii=False))
out={'scope':'Wongnai human judge search-query segmentation: longest food word criterion, specialized restaurant-search diagnostic only, not ordinary S/L or general word benchmark. Entire source permanently eval-only. No raw/gold publication; no model predictions, label boundary counts, or segmentation used for selection. Query IDs, no document metadata provided. Exact normalized and near query-family exclusion implemented; no claims about semantic paraphrases.',
'sourceURL':'https://github.com/wongnai/wongnai-corpus/blob/113ad2962374fa3274eeed7e4aa74540472e3bd5/search/labeled_queries_by_judges.txt','sourceSHA256':hashlib.sha256(b).hexdigest(),'sourceRows':rs0,'eligibleRaw':len(rs),'keptRows':len(m),'exclusions':dict(excl+C.Counter(bad.values())),'references':dict(refs),'historicalSelectedIndexVerified':found,
'rawMapSHA256':hashlib.sha256((P/'eligible-raw-map-private.json').read_bytes()).hexdigest(),'rawLengthBands':dict(C.Counter('5–9' if len(norm(r['text']))<10 else '10–19' if len(norm(r['text']))<20 else '20+' for r in sel)),'referenceHashes':refHashes}
(P/'eligibility-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k!='referenceHashes'},ensure_ascii=False,indent=2))
