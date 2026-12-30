"""Fetch independently selected new Wikipedia pages (not benchmark corpus)."""
import pathlib,re,json,urllib.request,random,concurrent.futures as cf,hashlib
D=pathlib.Path('data');v4=pathlib.Path('../wordseg-v4')
prior=set(json.load(open(v4/'source-v2/data/wiki-source.json'))['requested_offsets'])|set(json.load(open(v4/'source-v3/data/sources.json'))['wiki']['requested'])
rng=random.Random(4987291)
# Prespecified sample, separate docs for train and dev. No benchmark involved.
expected=json.loads((D/'source-wiki-new.json').read_text()) if (D/'source-wiki-new.json').exists() else None
requested=sorted(rng.sample([i*100 for i in range(1597) if i*100 not in prior],150));devpages=set(random.Random(789).sample(requested,5));pages=expected['retrieved'] if expected else requested
def get_page(offset):
 url=f'https://datasets-server.huggingface.co/rows?dataset=wikimedia%2Fwikipedia&config=20231101.th&split=train&offset={offset}&length=100'
 for i in range(3):
  try:
   with urllib.request.urlopen(url,timeout=60) as resp:return offset,json.load(resp)['rows']
  except Exception as e:
   if i==2: print('failed',offset,e,flush=True);return offset,[]
seen=set();train=[];dev=[];docs=[];retrieved=[];rng=random.Random(72923)
for off,rows in cf.ThreadPoolExecutor(max_workers=10).map(get_page,pages):
 if not rows: continue
 retrieved.append(off)
 for rec in rows:
  x=rec['row'];sent=[]
  for s in re.split(r'[\r\n]+|(?<=[.!?])\s+|\s{2,}',x['text']):
   s=s.strip()
   if 20<=len(s)<=220 and sum('ก'<=c<='๎' for c in s)/len(s)>.86:sent.append(s)
  rng.shuffle(sent)
  if sent:docs.append({'id':x['id'],'url':x['url'],'row_idx':rec['row_idx'],'dev':off in devpages})
  for s in sent[:10]:
   if s in seen:continue
   seen.add(s);(dev if off in devpages else train).append({'text':s,'doc':x['id']})
for rows in (train,dev):rng.shuffle(rows)
train=train[:65000];dev=dev[:1000]
meta={'dataset':'wikimedia/wikipedia','config':'20231101.th','license':'CC BY-SA 3.0 per dataset card','requested':requested,'retrieved':retrieved,'devPages':sorted(devpages),'documents':docs,'files':{}}
for name,rows in [('wiki-new-train',train),('wiki-new-dev',dev)]:
 p=D/(name+'.jsonl');p.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows));meta['files'][p.name]={'lines':len(rows),'chars':sum(len(r['text']) for r in rows),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
if expected:
 assert expected['files']==meta['files'], 'source snapshot differs; do not silently retrain'
else:(D/'source-wiki-new.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')))
print(meta['files'],flush=True)
