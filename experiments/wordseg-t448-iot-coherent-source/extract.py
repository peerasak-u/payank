import pathlib,json,re,hashlib,unicodedata,collections
from lxml import html
P=pathlib.Path('.');D=json.load(open('fetch-private.json'));S=json.load(open('selected-private.json'));source={x['path']:x for x in S};selected=[]
rank=lambda t:hashlib.sha256(('T448-coherent-v1:'+t).encode()).hexdigest()
normal=lambda t:re.sub(r'\s+',' ',t).strip()
th=lambda c:'\u0e00'<=c<='\u0e7f'
license_re=re.compile(r'CC\s*BY-SA\s*4\.0|Attribution-ShareAlike\s*4\.0',re.I)
bad=re.compile(r'^(?:รูป(?:ที่|ภาพ)?\s*[\d:]|ภาพ(?:ที่)?\s*[\d:]|ตัวอย่าง(?:โค้ด|โปรแกรม|ที่\s*[\d:])|ตาราง(?:ที่)?\s*[\d:]|แหล่งข้อมูล|ที่มา[:\s]|อ้างอิง[:\s]|เครดิต|หมายเหตุ[:\s]|อัปเดต[:\s]|พิมพ์เมื่อ|ภาพประกอบ|คลิก|ลิงก์|Reference|Credit|Figure|Table|Source|Update|Copyright)',re.I)
unsafe=re.compile(r'อาวุธ|ขีปนาวุธ|โดรนโจมตี|ระเบิด|ยิงเป้า|ระบบนำวิถี|สปายแวร์|malware|weapon|missile|explosive|targeting|jamming|deaut[h]?|exploit|keylogger',re.I)
# Predeclared stronger source-only cues from the *type* of T447 failures, not from new rows.
incomplete=re.compile(r'(?:ดังนี้|ต่อไปนี้|ดังต่อไปนี้|ดังที่เห็น|ดังรูป|ตามรูป|ในรูป|จากรูป|รูปด้านล่าง|รูปด้านบน|ภาพด้านล่าง|ภาพด้านบน|แสดงไว้|แสดงดัง|แสดงตัวอย่าง|ตัวอย่างดัง|โค้ดตัวอย่าง|ตัวอย่างโค้ด|ชุดคำสั่งต่อไป|คำสั่งต่อไป|คำสั่งดัง|โค้ดต่อไป|โค้ดดัง|ผลลัพธ์ด้าน|ผลลัพธ์ดัง|ด้านล่าง|ด้านบน|ข้างต้น|ก่อนหน้านี้|ในหัวข้อนี้|ขั้นตอนดัง|ตามลำดับต่อไป|โปรแกรมต่อไป|ตารางต่อไป|รายการต่อไป|สามารถทำได้ดัง|มีดัง|ได้แก่\s*[:：]|คือ\s*[:：]|เช่น\s*[:：])|[:：,;\-–]$',re.I)
reject=collections.Counter(); bycat=collections.Counter(); rootcounts=collections.Counter(); articleStatus=[]
index=next(x for x in D if x['path']=='index.html');assert 'local'in index
idx=html.fromstring(P.joinpath(index['local']).read_bytes());assert license_re.search(idx.text_content()) and 'IoT Engineering Education' in idx.text_content()
for f in D:
 if f['path']=='index.html':continue
 e=source[f['path']]
 if 'local'not in f:reject['fetch_failed']+=1;continue
 h=html.fromstring(P.joinpath(f['local']).read_bytes());m=h.xpath('//*[@role="main"]')
 if len(m)!=1 or not license_re.search(h.text_content()):reject['page_or_license']+=1;continue
 title=normal(' '.join(m[0].xpath('./h1//text()')[:20]))
 if not title or unsafe.search(title):reject['title_or_unsafe']+=1;continue
 candidates=[]
 for i,p in enumerate(m[0].xpath('./p')):
  if p.xpath('.//code|.//img|.//pre|.//blockquote|.//a|.//script|.//iframe|.//table|.//svg'):reject['nonprose']+=1;continue
  t=normal(p.text_content());l=len(t.encode('utf-16-le'))//2
  if not 30<=l<=180:reject['length']+=1;continue
  letters=[c for c in t if unicodedata.category(c)[0] in 'LMN']
  if not letters or sum(th(c)for c in letters)/len(letters)<.6:reject['thai_ratio']+=1;continue
  if incomplete.search(t) or bad.search(t) or unsafe.search(t) or re.search(r'https?://|www\.|\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b|\b(?:0[689]\d|02\d)[- ]?\d{3}[- ]?\d{4}\b|[<>={};]{2,}|[“”«»]|(?:^|\s)\d+[.)](?:\s|$)',t):reject['metadata_or_risky']+=1;continue
  if re.search(r'\b(?:import|include|void|uint32_t|printf|function)\b',t):reject['code_like']+=1;continue
  pos=e['path']+':'+str(i)
  candidates.append({'text':t,'path':e['path'],'root':e['root'],'category':e['category'],'paragraphIndex':i,'title':title,'pageSHA':e['sha'],'license':'CC BY-SA 4.0','sourceURL':'https://iot-kmutnb.github.io/blogs/'+e['path'].replace('index.html',''),'commit':'4cdce609c10750ed239d81ad308557844d010647','rank':rank(pos+':'+t)})
 chosen=sorted(candidates,key=lambda r:r['rank'])[:8]
 articleStatus.append({'path':e['path'],'root':e['root'],'candidateCount':len(candidates),'selected':len(chosen),'page_license':True})
 for r in chosen:
  r['id']='t448-'+rank(r['root']+':'+str(r['paragraphIndex'])+':'+r['text'])[:20]
  bycat[r['category']]+=1;rootcounts[r['root']]+=1;selected.append(r)
selected.sort(key=lambda r:(r['root'],r['rank']))
with open('candidate-provenance-private.jsonl','x')as f:
 for r in selected:f.write(json.dumps(r,ensure_ascii=False)+'\n')
with open('article-status-private.json','x')as f:json.dump(articleStatus,f,ensure_ascii=False)
receipt={'source':'IoT Engineering Education pinned project; extracted paragraphs not final accepted','pagesSelected':len(S),'pageStatusCount':len(articleStatus),'rows':len(selected),'roots':len(rootcounts),'byCategory':dict(bycat),'rejectCounts':dict(reject),'candidateRootCap':max(rootcounts.values(),default=0),'preManualPass':sum(min(3,n) for n in rootcounts.values())>=150 and len(rootcounts)>=50 and len(bycat)>=4}
json.dump(receipt,open('extraction-aggregate.json','x'),indent=2)
print(receipt)
