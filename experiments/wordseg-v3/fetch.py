"""Independent sources only (not any of the seven OpenThai word benchmark corpora).
Raw data not shipped. A manifest pins retrieved assets/pages and sampled text.
"""
import urllib.request,json,pathlib,random,concurrent.futures as cf,re,hashlib,bz2
D=pathlib.Path(__file__).parent/'data'
def download(url,name):
 p=D/name
 if not p.exists():
  with urllib.request.urlopen(url,timeout=120) as resp:p.write_bytes(resp.read())
 return p
def api(repo):return json.load(urllib.request.urlopen('https://huggingface.co/api/datasets/'+repo,timeout=30))
def info(p):return {'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
meta={}
manifest_path=D/'sources.json'
expected=json.loads(manifest_path.read_text()) if manifest_path.exists() else None
# NER labels are weak word boundaries, not word-segmentation gold.
repo='JonusNattapong/OpenThai-NER-Corpus';m=api(repo) if not expected else None;rev=expected['openner']['revision'] if expected else m['sha']
paths=[expected['openner']['path']] if expected else [f['rfilename'] for f in m['siblings'] if f['rfilename'].endswith('ThaiNER.jsonl')];assert len(paths)==1,paths
url='https://huggingface.co/datasets/'+repo+'/resolve/'+rev+'/'+paths[0]
p=download(url,'openner.jsonl');meta['openner']={'source':repo,'revision':rev,'path':paths[0],'license':'CC BY 3.0','url':url,**info(p)}
# ThaiNER excluded wholesale after the pre-freeze trial's post-freeze overlap audit.
# Tatoeba conversational raw text (only newly sampled source).
try:
 url='https://downloads.tatoeba.org/exports/per_language/tha/tha_sentences.tsv.bz2';p=download(url,'tatoeba.tsv.bz2');meta['tatoeba']={'source':'Tatoeba Thai sentence export','license':'CC BY 2.0 FR','url':url,**info(p)}
except Exception as e:print('Tatoeba unavailable:',e,flush=True)
# Wiki, new non-overlapping page sample, different offsets from v2.
previous=set(json.loads((D/'v2-wiki-source.json').read_text())['requested_offsets'])
rng=random.Random(293842)
pages=expected['wiki']['retrieved'] if expected else sorted(rng.sample([i*100 for i in range(1597) if i*100 not in previous],45))
def get_page(offset):
 url=f'https://datasets-server.huggingface.co/rows?dataset=wikimedia%2Fwikipedia&config=20231101.th&split=train&offset={offset}&length=100'
 for i in range(2):
  try:
   with urllib.request.urlopen(url,timeout=50) as resp:d=json.load(resp)
   return offset,d['rows']
  except Exception as e:
   if i==1:print('wiki page failed',offset,str(e),flush=True);return offset,[]
wiki=list(cf.ThreadPoolExecutor(max_workers=8).map(get_page,pages))
rows=[];doclist=[];rng=random.Random(2374);seen=set()
for off,p in wiki:
 for rec in p:
  x=rec['row'];sent=[]
  for s in re.split(r'[\r\n]+|(?<=[.!?])\s+|\s{2,}',x['text']):
   s=s.strip()
   if 25<=len(s)<=200 and sum('ก'<=c<='๎' for c in s)/len(s)>.85:sent.append(s)
  rng.shuffle(sent)
  if sent:doclist.append({'id':x['id'],'url':x['url'],'row_idx':rec['row_idx']})
  for s in sent[:10]:
   if s in seen:continue
   seen.add(s);rows.append({'text':s,'doc':x['id']})
rng.shuffle(rows);rows=rows[:24000]
p=D/'wiki.jsonl';p.write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows))
meta['wiki']={'dataset':'wikimedia/wikipedia','config':'20231101.th','license':'CC BY-SA 3.0 per dataset card','requested':pages,'retrieved':[o for o,p in wiki if p],'documents':doclist,'lines':len(rows),'chars':sum(len(x['text']) for x in rows),**info(p)}
if expected:
 for k,v in expected.items():
  assert k in meta and v['sha256']==meta[k]['sha256'],f'Source changed: {k}; refusing a different training dataset'
else:
 manifest_path.write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')))
print({k:{a:b for a,b in v.items() if a!='documents'} for k,v in meta.items()},flush=True)
