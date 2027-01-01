"""Raw-only prospective travel/life eval candidate freeze, no model or label inspection."""
import pathlib,json,re,unicodedata,hashlib,collections as C
P=pathlib.Path(__file__).resolve().parent;W=P.parent; R=pathlib.Path('/tmp/payank-next')
H=lambda s:hashlib.sha256(s.encode()).hexdigest(); sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s)); G=lambda t:{t[i:i+5] for i in range(max(0,len(t)-4))}
def near(s,g,q,h,n):
 u=len(g)+len(h)-n;mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s)) or (u and n/u>=.8) or (mn>=12 and n/mn>=.95 and mn/mx>=.6)
src=P/'source-wiki-private.json'; pages=json.loads(src.read_text());assert len(pages)==262
raw=[]; docs=C.Counter()
# Prefer ordinary paragraphs, no markup, bullet lists, contacts, addresses, prices/listing metadata, or scraped person data.
for row in pages:
 title=row['title'];r=row['revisions'][0]; t=r['slots']['main']['content']
 if re.search(r'(?i)(main page|manual|template|category|หน้าหลัก|ทดลอง|บทความ|sandbox|โครงร่าง)',title) or t.lstrip().lower().startswith('#redirect'):continue
 for line0,l in enumerate(t.splitlines()):
  if l.startswith((' ','*','#',':',';','=','!','-')) or re.search(r"[\[\]{}<>|\\@]|https?://|www\.|''|โทรศัพท์|เบอร์โทร|โทร\.|อีเมล|เลขที่|(?:\d[- .]?){7,}",l):continue
  ws=list(re.finditer(r'\S+',l));a=0
  while a<len(ws):
   z=a
   while z+1<len(ws) and ws[z+1].end()-ws[a].start()<=180:z+=1
   start,end=ws[a].start(),ws[z].end(); text=l[start:end];a=z+1
   if not 35<=len(text)<=180 or len(re.findall('[ก-ฮ]',text))<20 or len(re.findall('[ก-ฮ]',text))/max(1,len(norm(text)))<.40:continue
   assert l[start:end]==text
   raw.append({'text':text,'document':title,'family':title,'pageId':row['pageid'],'revisionId':r['revid'],'revisionTimestamp':r['timestamp'],'sourceURL':'https://incubator.wikimedia.org/w/index.php?oldid='+str(r['revid']),'attributionURL':'https://incubator.wikimedia.org/w/index.php?title='+__import__('urllib.parse',fromlist=['quote']).quote(title)+'&action=history','line0':line0,'start':start,'end':end,'source':'th-wikivoyage-incubator','license':'CC BY-SA 4.0','licenseURL':'https://creativecommons.org/licenses/by-sa/4.0/','partition':'held','textSha256':H(text)})
   docs[title]+=1
ss=[norm(x['text'])for x in raw];gs=list(map(G,ss));ix=C.defaultdict(list);exact=C.defaultdict(list)
for i,g in enumerate(gs):
 exact[ss[i]].append(i)
 for k in g:ix[k].append(i)
bad={};refs=C.Counter();hashes={}
def scan(t,source):
 q=norm(t);h=G(q);refs[source]+=1
 for i in exact.get(q,[]):bad.setdefault(i,source)
 for i,n in C.Counter(i for k in h for i in ix.get(k,()) if i not in bad).items():
  if near(ss[i],gs[i],q,h,n):bad[i]=source
def record(p):
 hashes[str(p.relative_to(W))if p.is_relative_to(W) else str(p)]=sha(p)
def scanfile(p,source):
 record(p)
 for l in p.open():
  r=json.loads(l)
  if 'text' in r:scan(r['text'],source)
def scanmap(p,source):
 record(p)
 for r in json.loads(p.read_text()).values():
  if 'text' in r:scan(r['text'],source)
scanfile(W/'payank-t121-active-growth/clean-train-private.jsonl','v13')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 scanfile(W/d/'dataset-final-private.jsonl','historic')
 for p in (W/d).glob('raw-batch-*.jsonl'):scanfile(p,'historic')
 p=W/d/'raw-map-private.json'
 if p.exists():scanmap(p,'historic')
for d in ['payank-t155-guideline-data','payank-t157-natural-train','payank-t164-social-raw']:
 scanmap(W/d/'raw-map-private.json','recent')
 scanfile(W/d/'train-new-private.jsonl','recent-train')
scanfile(R/'t18-repair-data/dev.jsonl','historic-dev')
scanfile(R/'quality-t23-refine/train.jsonl','historic-legacy-train')
for d in ['payank-t186-new-natural','payank-t194-everyday-train']:
 for p in (W/d).glob('*raw-map-private.json'):scanmap(p,d)
 for p in (W/d).glob('*train-new-private.jsonl'):scanfile(p,d)
 for p in (W/d).glob('*private.txt'):
  record(p)
  for l in p.read_text().splitlines():scan(l.replace('|',''),d)
rp=W/'payank-validation-reserve-registry-private.json';record(rp)
reg=json.loads(rp.read_text())
assert {'T187','T190'}<={x['id'] for x in reg['reserves']}
for r in reg['reserves']:
 p=W/r['map'];assert sha(p)==r['sha256'];scanmap(p,'reserve-'+r['id'])
p=W/'payank-t159-wisesight-human-reserve/source-private.label';record(p)
for l in p.read_text().splitlines():scan(l.replace('|',''),'all-wisesight1000-raw')
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:scanfile(R/'verification/benchmark/data'/f'{k}.jsonl','official-raw')
assert refs['official-raw']==40073
groups=C.defaultdict(list)
for i,r in enumerate(raw):
 if i not in bad:groups[r['document']].append(i)
for d,a in groups.items():a.sort(key=lambda i:H('T195-wy-v1:'+d+':'+str(raw[i]['line0'])+':'+str(raw[i]['start'])+':'+ss[i]))
picked=[];bydoc=C.Counter()
for round_ in range(4):
 for d in sorted(groups,key=lambda d:H('T195-doc-v1:'+d)):
  while groups[d]:
   i=groups[d].pop(0)
   if any(near(ss[i],gs[i],ss[j],gs[j],len(gs[i]&gs[j]))for j in picked):bad[i]='within-near';continue
   picked.append(i);bydoc[d]+=1;break
  if len(picked)>=144:break
 if len(picked)>=144:break
assert len(picked)>=120,(len(picked),len(docs),len(groups),dict(C.Counter(bad.values())))
picked.sort(key=lambda i:H('T195-blind:'+ss[i]));mapping={};batches=[[] for _ in range(4)]
for k,i in enumerate(picked,1):
 r=raw[i];key=f'V{k:04}';mapping[key]=r;batches[(k-1)%4].append({'reviewId':key,'text':r['text']})
for i,b in enumerate(batches,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in b))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2)+'\n')
out={'scope':'Prospective eval-only natural travel/life text diagnostic for long granularity. No model or label inspection, no training; CC BY-SA attribution via per-revision/history URLs. Plain unmodified line substrings, no markup, no contact/listing details; document-diverse deterministic raw-length eligibility and hash selection.','source':'Thai Wikivoyage open test wiki at Wikimedia Incubator','sourceURL':'https://incubator.wikimedia.org/wiki/Wy/th','licenseEvidence':'https://incubator.wikimedia.org/wiki/Help:Manual','licenseURL':'https://creativecommons.org/licenses/by-sa/4.0/','sourceSHA256':sha(src),'sourceIndexSHA256':sha(P/'page-index-private.json'),'sourcePages':len(pages),'candidateRows':len(raw),'candidateDocuments':len(docs),'eligibleDocuments':len(groups),'referenceCounts':dict(refs),'referenceHashes':hashes,'exclusions':dict(C.Counter(bad.values())),'rows':len(mapping),'documents':len(bydoc),'maxPerDocument':max(bydoc.values()),'documentCounts':dict(bydoc),'batches':[len(b)for b in batches],'mapSHA256':sha(P/'raw-map-private.json')}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k not in ['referenceHashes','documentCounts']},ensure_ascii=False,indent=2))
