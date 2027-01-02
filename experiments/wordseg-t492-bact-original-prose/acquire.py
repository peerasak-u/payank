import json,hashlib,re,urllib.request,unicodedata,collections,datetime,concurrent.futures
from pathlib import Path
from lxml import html
from urllib.parse import urlparse
u=json.loads(Path('../T491-bact-safe-slug-inventory/inventory-private.json').read_text());assert len(u)==263
rank=lambda t:hashlib.sha256(('T492-source-v1:'+t).encode()).hexdigest()
yrs=collections.defaultdict(list)
for p in u:yrs[p.split('/')[3]].append(p)
selected=sorted(p for y,v in yrs.items()for p in sorted(v,key=rank)[:35]);assert len(selected)==176
Path('selected-urls-private.json').open('x').write(json.dumps(selected))
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**k):return None
opener=urllib.request.build_opener(NoRedirect())
def fetch(url):
 try:
  with opener.open(urllib.request.Request(url,headers={'User-Agent':'Payank-licensed-prose-QA/1.0','Accept':'text/html'}),timeout=20)as r:
   assert r.status==200 and urlparse(r.geturl()).hostname=='bact.blogspot.com';b=r.read(300001)
  assert len(b)<=300000
  return url,b,datetime.datetime.now(datetime.timezone.utc).isoformat()
 except Exception:return url,None,None
unsafe=re.compile(r'เพลง|เนื้อร้อง|เนื้อเพลง|มิวสิควิดีโอ|อาวุธ|ขีปนาวุธ|ระเบิด|ยิงเป้า|สปายแวร์|malware|weapon|missile|explosive|exploit|keylogger|แปลจาก|คัดลอก|บทความจาก|อ้างจาก|คัดมาจาก|จากหนังสือ|หนังสือพิมพ์|ลิงก์เพลง|lyrics|soundtrack|movie|song|film|music|copyright',re.I)
pii=re.compile(r'https?://|www\.|\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b|\b(?:0[689]\d|02\d)[- ]?\d{3}[- ]?\d{4}\b|[“”«»"]|(?:^|\s)\d+[.)](?:\s|$)|^[>\-*]',re.I)
incomplete=re.compile(r'(?:ดังนี้|ต่อไปนี้|ดังต่อไปนี้|ดังที่เห็น|ดังรูป|ตามรูป|ในรูป|จากรูป|รูปด้านล่าง|รูปด้านบน|ภาพด้านล่าง|ภาพด้านบน|แสดงไว้|แสดงดัง|แสดงตัวอย่าง|ตัวอย่างดัง|โค้ดตัวอย่าง|ตัวอย่างโค้ด|ด้านล่าง|ด้านบน|ข้างต้น|ก่อนหน้านี้|ขั้นตอนดัง)|[:：,;\-–]$',re.I)
license_re=re.compile(r'Creative Commons Attribution-ShareAlike 3\.0 Thailand License',re.I)
def cls(name):return 'contains(concat(" ",normalize-space(@class)," ")," '+name+' ")'
def norm(s):return re.sub(r'\s+',' ',s).strip()
def thai_ratio(t):
 ls=[c for c in t if unicodedata.category(c)[0] in 'LMN'];return sum('\u0e00'<=c<='\u0e7f'for c in ls)/max(1,len(ls))
bad=collections.Counter();root={};docStatus=[]
# Walk only plain blocks; excluded descendants mark current block unsuitable, not silently removed.
def blocks(node):
 chunks=[];cur=[];flag=False;breaks=0
 reject={'a','blockquote','q','code','pre','script','style','img','svg','object','embed','audio','video','iframe','ul','ol','li','table','figure','figcaption'}
 def flush():
  nonlocal cur,flag,breaks
  t=norm(''.join(cur))
  if t:chunks.append((t,flag))
  cur=[];flag=False;breaks=0
 def text(t):
  nonlocal breaks
  if t:
   cur.append(t)
   if t.strip():breaks=0
 def walk(n):
  nonlocal flag,breaks
  tag=n.tag.lower() if isinstance(n.tag,str)else ''
  if tag in reject:
   flag=True;return
  if tag in ('p','div','section','h1','h2','h3','h4','hr'):flush()
  if tag=='br':
   cur.append(' ');breaks+=1
   if breaks>=2:flush()
   return
  text(n.text)
  for k in n:
   walk(k);text(k.tail)
  if tag in ('p','div','section','h1','h2','h3','h4','hr'):flush()
 walk(node);flush();return chunks
with concurrent.futures.ThreadPoolExecutor(max_workers=5)as ex:
 for url,b,utc in ex.map(fetch,selected):
  if b is None:bad['fetchOrCap']+=1;continue
  h=html.fromstring(b);pageSHA=hashlib.sha256(b).hexdigest()
  canon=h.xpath('//link[@rel="canonical"]/@href')
  if canon and (len(canon)!=1 or canon[0].replace('http:','https:')!=url):bad['canonicalMismatch']+=1;continue
  if not license_re.search(h.text_content()):bad['licenseMissing']+=1;continue
  body=h.xpath('//*['+cls('post-body')+']')
  titles=h.xpath('//*['+cls('post-title')+']')
  if len(body)!=1 or len(titles)!=1:bad['postGeometry']+=1;continue
  title=norm(titles[0].text_content())
  if not title or unsafe.search(title) or pii.search(title):bad['titleRisk']+=1;continue
  # Reject original body's explicit third-party/unsafe provenance cues before extraction.
  t=norm(body[0].text_content())
  if unsafe.search(t):bad['bodyProvenanceRisk']+=1;continue
  cand=[]
  for j,(p,flag)in enumerate(blocks(body[0])):
   if flag:bad['nonproseMarkup']+=1;continue
   if not 40<=len(p.encode('utf-16-le'))//2<=240:bad['length']+=1;continue
   if thai_ratio(p)<.60:bad['ThaiRatio']+=1;continue
   if pii.search(p)or incomplete.search(p)or unsafe.search(p):bad['riskyOrIncomplete']+=1;continue
   k=rank(url+':'+str(j)+':'+p);cand.append({'id':'t492-'+k[:20],'root':url,'paragraphIndex':j,'rank':k,'text':p,'title':title,'sourceURL':url,'license':'CC BY-SA 3.0 Thailand','sourceHost':'bact.blogspot.com','pageSHA256':pageSHA,'retrievedUTC':utc})
  if cand:root[url]=sorted(cand,key=lambda x:x['rank'])[:4]
  docStatus.append({'url':url,'pageSHA256':pageSHA,'candidateCount':len(cand)})
rows=[r for k,v in sorted(root.items())for r in v];years=collections.Counter(x.split('/')[3]for x in root);possible=sum(min(2,len(v))for v in root.values())
out={'selectedDocs':len(selected),'sourceGeometryRightsCheckedDocs':len(docStatus),'candidateRows':len(rows),'rootsWithCandidates':len(root),'possibleMax2PerRoot':possible,'years':dict(sorted(years.items())),'rejectCounts':dict(bad),'preManualPass':len(root)>=80 and possible>=140 and len(years)>=4}
with Path('candidate-provenance-private.jsonl').open('x')as f:
 for row in rows:f.write(json.dumps(row,ensure_ascii=False)+'\n')
Path('article-status-private.json').open('x').write(json.dumps(docStatus))
Path('extraction-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
