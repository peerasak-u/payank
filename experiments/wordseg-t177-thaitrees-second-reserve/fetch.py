"""Public ThaiTrees raw text only. No segmented_text, parser, lexicon or labels retained.
Short excerpts, one per source document; no full documents or raw text published."""
import urllib.request,urllib.parse,json,collections,random,hashlib,re,concurrent.futures,pathlib,time
P=pathlib.Path.cwd();domains={'news':100846,'wikipedia':175069,'spoken':2505,'social_media':87700}
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
def excerpt(t,doc,domain):
 if not t or '|'in t:return None
 if 12<=len(t)<=180:
  a=t
 else:
  spans=list(re.finditer(r'\S+',t));candidates=[]
  for i,m in enumerate(spans):
   n=0
   for j in range(i,min(i+25,len(spans))):
    z=spans[j].end()-m.start()
    if z>180:break
    if z>=35:n=j
   if n>=i and 35<=spans[n].end()-m.start()<=180:candidates.append((m.start(),spans[n].end()))
  if not candidates:return None
  rng=random.Random(int(H('T177:excerpt:'+domain+':'+doc)[:16],16));a,b=rng.choice(candidates);a=t[a:b]
 if len(a)<12 or len(a)>180 or not re.search('[ก-ฮ]',a) or re.search(r'(?i)[\w.+-]+@[\w.-]+\.[a-z]{2,}|@[A-Za-z0-9_]{2,}|(?:\d[\s-]*){9,}|https?://\S*\?',a):return None
 return a
priorFamilies={json.loads(l)['family'] for l in (P.parent/'payank-t172-thaitrees-reserve/raw-pool-private.jsonl').open()}
def collect(item):
 domain,num=item;rng=random.Random(int(H('T177:offsets:'+domain)[:16],16))
 offsets=rng.sample(list(range(0,num-20,20)),14);out=[];meta=[];seen=set()
 for offset in offsets:
  u='https://datasets-server.huggingface.co/rows?'+urllib.parse.urlencode({'dataset':'nlp-chula/ThaiTrees','config':'raw','split':domain,'offset':offset,'length':20})
  j=None
  for attempt in range(2):
   try:
    with urllib.request.urlopen(u,timeout=35)as res:j=json.load(res)
    break
   except Exception as e:
    if attempt==1:meta.append({'offset':offset,'error':type(e).__name__})
    else:time.sleep(1)
  if j is None:continue
  meta.append({'offset':offset,'returned':len(j.get('rows',[]))})
  for item in j.get('rows',[]):
   r=item['row'];doc=str(r['id']);t=r.get('text','');title=r.get('title')or''
   if doc in seen or 'text'in item.get('truncated_cells',[]) or 'ThaiTrees:'+domain+':'+H(doc)[:24] in priorFamilies:continue
   if domain=='spoken' and re.search(r'เพลง|เนื้อร้อง|ซับไตเติล|subtitle|lyrics|karaoke',title,re.I):continue
   a=excerpt(t,doc,domain)
   if a is None:continue
   seen.add(doc);url=r.get('url')or'';host=urllib.parse.urlparse(url).hostname or 'unspecified'
   out.append({'id':'T177:'+domain+':'+H(doc)[:16],'family':'ThaiTrees:'+domain+':'+H(doc)[:24],'source':domain,'sourceHost':host,'docIdSha256':H(doc),'text':a,'rawSha256':H(a)})
 return domain,out,meta
with concurrent.futures.ThreadPoolExecutor(max_workers=4)as e:results=list(e.map(collect,domains.items()))
meta={};rows=[]
for d,a,m in results:rows+=a;meta[d]={'candidates':len(a),'requests':m}
(P/'raw-pool-private.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in rows))
out={'scope':'Public ThaiTrees raw/text field only; no tokenized/parsed fields retained or used. One short original contiguous excerpt per document; exclude every T172 raw-pool source document. Eval-only pending raw dedupe and triple blind labels. No raw publication.','source':'https://huggingface.co/datasets/nlp-chula/ThaiTrees','paper':'https://arxiv.org/abs/2609.27558','license':'CC-BY-SA-4.0','byDomain':meta,'candidates':len(rows),'poolSHA256':hashlib.sha256((P/'raw-pool-private.jsonl').read_bytes()).hexdigest()}
(P/'fetch-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['candidates']for k,v in meta.items()},len(rows),flush=True)
