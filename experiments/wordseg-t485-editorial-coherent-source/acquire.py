import re,json,hashlib,urllib.request,unicodedata,collections,concurrent.futures
from pathlib import Path
src=json.loads(Path('../T483-programming-editorials-metadata/inventory-private.json').read_text());assert len(src)==119
base='https://raw.githubusercontent.com/programming-in-th/solutions/ef32f61bbbd3be0ac16df1935b22b4c8d890c1b8/'
assert sum(r['size']for r in src)<=1_000_000 and max(r['size']for r in src)<=25_000
# No embedded resources or external paths fetched.
def fetch(e):
 try:
  with urllib.request.urlopen(urllib.request.Request(base+e['path'],headers={'User-Agent':'Payank-licensed-prose-QA/1.0'}),timeout=25) as r:
   assert r.status==200;b=r.read(e['size']+1)
  assert len(b)==e['size'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==e['sha']
  return e,b.decode('utf-8')
 except Exception as ex:return e,None
invalid=re.compile(r'(^\s*(?:[-+*]\s|\d+[.)]\s|#|>|\|)|`|\$|\\[\[\](){}]|[<>]|\[.*?\]\(|https?://|www\.|[“”«»"]|[{}=]|\b(?:import|include|printf|void)\b|อาวุธ|ขีปนาวุธ|ระเบิด|ยิงเป้า|สปายแวร์|malware|weapon|missile|explosive|exploit|keylogger|อีเมล|\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b|\b(?:0[689]\d|02\d)[- ]?\d{3}[- ]?\d{4}\b)',re.I)
incomplete=re.compile(r'(?:ดังนี้|ต่อไปนี้|ดังต่อไปนี้|ดังที่เห็น|ดังรูป|ตามรูป|ในรูป|จากรูป|รูปด้านล่าง|รูปด้านบน|ภาพด้านล่าง|ภาพด้านบน|แสดงไว้|แสดงดัง|แสดงตัวอย่าง|ตัวอย่างดัง|โค้ดตัวอย่าง|ตัวอย่างโค้ด|ชุดคำสั่งต่อไป|คำสั่งต่อไป|คำสั่งดัง|โค้ดต่อไป|โค้ดดัง|ผลลัพธ์ด้าน|ผลลัพธ์ดัง|ด้านล่าง|ด้านบน|ข้างต้น|ก่อนหน้านี้|ขั้นตอนดัง|ตามลำดับต่อไป|โปรแกรมต่อไป|ตารางต่อไป|รายการต่อไป|สามารถทำได้ดัง)|[:：,;\-–]$',re.I)
bad=collections.Counter();roots={};downloaded=0
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
 for e,s in ex.map(fetch,src):
  if s is None:bad['fetchFailed']+=1;continue
  downloaded+=1;root=Path(e['path']).stem.rstrip('.-_').lower()
  # Parse blocks without interpreting markup. Exclude fenced, metadata, indented/list and any HTML.
  blocks=[];cur=[];fence=None;front=s.startswith('---\n');infront=front
  for j,line in enumerate(s.splitlines()):
   if infront:
    if j and line.strip()=='---':infront=False
    continue
   m=re.match(r'^\s*(`{3,}|~{3,})',line)
   if m:
    if cur:blocks.append(cur);cur=[]
    if fence is None:fence=m[1][0]
    elif fence==m[1][0]:fence=None
    continue
   if fence is not None:continue
   if not line.strip():
    if cur:blocks.append(cur);cur=[]
    continue
   cur.append(line)
  if cur:blocks.append(cur)
  firstPlain=True
  for i,b in enumerate(blocks):
   if any(x.startswith(('    ','\t'))or invalid.search(x)for x in b):bad['markupOrRisk']+=1;continue
   t=re.sub(r'\s+',' ',' '.join(b)).strip()
   ll=[c for c in t if unicodedata.category(c)[0] in 'LMN'];thai=sum('\u0e00'<=c<='\u0e7f'for c in ll)
   if not ll or thai/len(ll)<.60:bad['nonThai']+=1;continue
   if firstPlain:firstPlain=False;bad['firstProseSkipped']+=1;continue
   if not 40<=len(t.encode('utf-16-le'))//2<=240:bad['length']+=1;continue
   if incomplete.search(t)or re.search(r'^(?:โจทย์|กำหนดให้|ข้อกำหนด|ข้อมูลนำเข้า|ข้อมูลส่งออก|ตัวอย่าง|ที่มา|อ้างอิง|แปลจาก)',t):bad['incompleteOrProblem']+=1;continue
   k=hashlib.sha256(('T485-original:'+root+':'+str(i)+':'+t).encode()).hexdigest()
   roots.setdefault(root,[]).append({'id':'t485-'+k[:20],'root':root,'path':e['path'],'blob':e['sha'],'paragraphIndex':i,'rank':k,'text':t,'sourceURL':base+e['path'],'license':'CC BY 4.0','commit':'ef32f61bbbd3be0ac16df1935b22b4c8d890c1b8'})
rows=[x for k,v in sorted(roots.items())for x in sorted(v,key=lambda x:x['rank'])[:4]]
possible=sum(min(2,len(v))for v in roots.values())
receipt={'downloadedVerifiedDocs':downloaded,'allEligibleDocs':len(src),'candidateRows':len(rows),'rootsWithCandidates':len(roots),'possibleMax2PerRoot':possible,'rejectCounts':dict(bad),'preManualPass':len(roots)>=60 and possible>=100}
with Path('candidate-provenance-private.jsonl').open('x')as f:
 for x in rows:f.write(json.dumps(x,ensure_ascii=False)+'\n')
Path('extraction-aggregate.json').open('x').write(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
