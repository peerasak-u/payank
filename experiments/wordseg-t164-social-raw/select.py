import json,pathlib,hashlib,re,unicodedata,collections as C,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'))
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));G=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
def band(t):return '12-40'if len(t)<=40 else '41-79'if len(t)<=79 else '80-180'
meta=json.loads((P/'source-aggregate.json').read_text())
rows=[];badFormat=C.Counter()
for part in meta['parts']:
 f=P/(part['name']+'-raw-private.txt');assert hashlib.sha256(f.read_bytes()).hexdigest()==part['integrity'].split()[1]
 a=f.read_text().splitlines();assert len(a)==part['end']-part['start']+1
 for i,t in enumerate(a,part['start']):
  s=norm(t)
  if not 12<=len(t)<=180 or len(s)<10 or '|'in t or not re.search('[ก-ฮ]',t):badFormat['format-or-length']+=1;continue
  # Dataset already de-identifies. Extra filter for contact identifiers, public URLs with query secrets.
  if re.search(r'(?i)[\w.+-]+@[\w.-]+\.[a-z]{2,}|@[A-Za-z0-9_]{2,}|(?:\d[\s-]*){9,}|https?://\S*\?',t):badFormat['contact-or-long-digit']+=1;continue
  rows.append({'id':'T164:'+part['name']+':'+str(i),'source':'wisesight-raw-'+part['name'],'category':band(t),'text':t,'family':'T164:'+part['name']+':'+str(i),'norm':s})
gs=[G(r['norm'])for r in rows];ix=C.defaultdict(list)
for i,g in enumerate(gs):
 for k in g:ix[k].append(i)
bad={};refs=C.Counter()
def near(s,g,q,h,n):
 u=len(g|h);mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
def scan(t,source):
 q=norm(t);h=G(q);refs[source]+=1
 for i,n in C.Counter(i for k in h for i in ix.get(k,())if i not in bad).items():
  if near(rows[i]['norm'],gs[i],q,h,n):bad[i]=source
 if len(q)<5:
  for i,r in enumerate(rows):
   if r['norm']==q:bad.setdefault(i,source)
for l in (W/'payank-t121-active-growth/clean-train-private.jsonl').open():scan(json.loads(l)['text'],'v13')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 for l in (W/d/'dataset-final-private.jsonl').open():scan(json.loads(l)['text'],'historic')
 for p in (W/d).glob('raw-batch-*.jsonl'):
  for l in p.open():
   x=json.loads(l)
   if 'text'in x:scan(x['text'],'historic')
for d in ['payank-t155-guideline-data','payank-t157-natural-train']:
 for r in json.loads((W/d/'raw-map-private.json').read_text()).values():scan(r['text'],'current')
for l in (R/'t18-repair-data/dev.jsonl').open():scan(json.loads(l)['text'],'historic-dev')
reg=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
for res in reg['reserves']:
 p=W/res['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==res['sha256']
 for r in json.loads(p.read_text()).values():scan(r['text'],'reserve-'+res['id'])
# Exclude entire Wisesight-1000 source, not only the filtered 824. Reconstruct raw only.
p=W/'payank-t159-wisesight-human-reserve/source-private.label';assert hashlib.sha256(p.read_bytes()).hexdigest()=='0d3f8f9958bbee6f9fcc9637fc41ca509ff0d42f1f204e7baaf633c1d2390f90'
for l in p.read_text().splitlines():scan(l.replace('|',''),'all-wisesight1000-raw')
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 for l in (R/'verification/benchmark/data'/f'{k}.jsonl').open():scan(json.loads(l)['text'],'official-raw')
assert refs['official-raw']==40073
# Cross candidate raw exact/near exclusion, no candidate model feedback.
selected=[];chosen=set();seen=[]
for source in sorted(set(r['source']for r in rows)):
 avail=[i for i,r in enumerate(rows)if r['source']==source and i not in bad]
 avail.sort(key=lambda i:H('T164-social-sample-v1:'+rows[i]['id']+':'+rows[i]['norm']))
 # Predeclared up to 300 per group; length bands reflect real message lengths.
 for i in avail:
  if sum(rows[j]['source']==source for j in chosen)>=300:break
  s=rows[i]['norm'];g=gs[i]
  if any(near(s,g,q,h,len(g&h))for q,h in seen):bad[i]='within-near';continue
  seen.append((s,g));chosen.add(i)
 for key in ['12-40','41-79','80-180']:
  arr=[i for i in chosen if rows[i]['source']==source and rows[i]['category']==key]
  arr.sort(key=lambda i:H('T164-frozen-partition-v1:'+rows[i]['id']))
  n=round(len(arr)*.20)
  for j,i in enumerate(arr):
   r=dict(rows[i]);r.pop('norm');r['partition']='held'if j<n else 'train';selected.append(r)
selected.sort(key=lambda r:H('T164-blind-v1:'+r['id']));m={};groups=[[]for _ in range(12)]
for i,r in enumerate(selected):
 k=f'W{i+1:04d}';m[k]=r;groups[i%12].append({'reviewId':k,'text':r['text']})
for i,a in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in a))
(P/'raw-map-private.json').write_text(json.dumps(m,ensure_ascii=False))
held={k:{'text':r['text'],'family':r['family'],'partition':'held'}for k,r in m.items()if r['partition']=='held'}
(P/'held-raw-map-private.json').write_text(json.dumps(held,ensure_ascii=False))
out={'scope':'Social raw only, no sentiment or segmentation labels. Up to 300 per source category, 80/20 frozen train/held inside source×length. Exclude prior/current/reserves, all 993 Wisesight-1000 and 40,073 official raw (including Wisesight160), near duplicates and contact-like data, before any annotations or scoring. No raw publication.','sourceRows':sum(int(p['integrity'].split()[0])for p in meta['parts']),'formatExcluded':dict(badFormat),'comparisonExcluded':dict(C.Counter(bad.values())),'references':dict(refs),'rows':len(m),'bySourcePart':{':'.join(k):v for k,v in C.Counter((r['source'],r['partition'])for r in m.values()).items()},'batchSizes':list(map(len,groups)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest(),'heldMapSHA256':hashlib.sha256((P/'held-raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
