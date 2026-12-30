"""Predeclared independent lexical-coverage augmentation; no benchmark access.
Thai headword facts from CC BY-SA Wiktionary. Original templates below, never
use source examples/glosses. Labels are synthetic weak supervision, not gold.
"""
import pathlib,hashlib,json,gzip,re,random,collections,sys
D=pathlib.Path(__file__).resolve().parent;OUT=D/'data';OUT.mkdir(exist_ok=True)
src=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else D/'../../../lex-source/th-wiktionary.jsonl.gz'
SHA='660dcdc5b1534f254af435694c5a978a335885548fa5f4d2adfc8b2aeeba7703'
assert hashlib.sha256(src.read_bytes()).hexdigest()==SHA
templates={
'noun':[
"นักวิจัย|รวบรวม|ข้อมูล|เกี่ยวกับ|X|เพื่อ|อธิบาย|ที่มา|และ|ความสำคัญ",
"รายงาน|ฉบับ|ล่าสุด|กล่าวถึง|X|ใน|บริบท|ของ|สังคม|ปัจจุบัน",
"ใน|ห้องเรียน|วันนี้|ครู|ยกตัวอย่าง|X|ให้|นักเรียน|ลอง|อภิปราย",
"ผู้เขียน|เลือก|ใช้|X|เป็น|ประเด็น|หลัก|ของ|บทความ",
"เมื่อ|พูดถึง|X|หลาย|คน|มัก|นึกถึง|เรื่อง|อื่น|ที่|เกี่ยวข้อง",
"จาก|ประสบการณ์|ที่ผ่านมา|เรา|ได้|เรียนรู้|เกี่ยวกับ|X|มากขึ้น",
"รายละเอียด|ของ|X|ถูก|บันทึก|ไว้|ใน|เอกสาร|อย่าง|เป็น|ระบบ",
"ชุมชน|แห่ง|นี้|เปิด|พื้นที่|ให้|คน|ทั่วไป|แลกเปลี่ยน|ความรู้|เรื่อง|X",
"ความเข้าใจ|เรื่อง|X|อาจ|เปลี่ยนแปลง|ไป|ตาม|ประสบการณ์|ของ|แต่ละ|คน",
"บท|ถัดไป|จะ|อธิบาย|ความแตกต่าง|ระหว่าง|X|กับ|แนวคิด|อื่น",
"เรา|สามารถ|หา|ข้อมูล|เพิ่มเติม|เกี่ยวกับ|X|ได้|จาก|แหล่ง|ที่|น่าเชื่อถือ",
"บาง|ครั้ง|การ|ศึกษาวิจัย|เกี่ยวกับ|X|จำเป็นต้อง|ใช้|เวลา|หลาย|ปี",
"ประเด็น|หนึ่ง|ที่|ได้รับ|ความสนใจ|ใน|การประชุม|คือ|X",
"หนังสือ|เล่ม|นี้|มี|ดัชนี|ที่|ช่วย|ให้|ค้นหา|X|ได้|ง่าย|ขึ้น",
"ผม|สงสัย|ว่า|คน|สมัยก่อน|รู้จัก|X|มา|ตั้งแต่|เมื่อไร",
"ก่อน|จะ|ตัดสินใจ|เรา|ควร|พิจารณา|บทบาท|ของ|X|ให้|รอบด้าน",
],
'verb':[
"ถ้า|จำเป็น|ต้อง|X|ก็|ควร|เตรียมตัว|ให้|พร้อม|ก่อน",
"หลังจาก|X|เสร็จ|แล้ว|เขา|จึง|บันทึก|ผล|ไว้|ใน|สมุด",
"บาง|คน|เลือก|ที่|จะ|X|ด้วย|วิธี|ที่|แตกต่าง|จาก|เดิม",
"ผม|เพิ่ง|ได้|ลอง|X|เมื่อวาน|เป็น|ครั้ง|แรก",
"เขา|ยัง|ไม่|ได้|X|เพราะ|มี|เรื่อง|อื่น|ต้อง|จัดการ|ก่อน",
"เรา|อาจ|X|ได้|ดี|ขึ้น|ถ้า|เข้าใจ|ข้อจำกัด|ของ|ตัวเอง",
"ใน|ตอนแรก|ทุกคน|คิด|ว่า|ไม่|จำเป็น|ต้อง|X",
"เมื่อ|ถึง|เวลา|ที่|เหมาะสม|จึง|ค่อย|X|ตาม|แผน|ที่|กำหนด",
"ถ้า|มี|โอกาส|เขา|อยาก|ลอง|X|อีก|สัก|ครั้ง",
"คน|ที่|เคย|X|มา|ก่อน|อาจ|ให้|คำแนะนำ|ที่|เป็น|ประโยชน์",
"แม้|จะ|พยายาม|X|หลาย|ครั้ง|แต่|ผล|ก็|ยัง|ไม่|เหมือน|เดิม",
"ก่อน|ที่|เรา|จะ|X|ควร|คิดถึง|ผล|ที่|อาจ|ตามมา",
],
'adj':[
"บาง|คน|มองว่า|สิ่ง|นี้|มี|ลักษณะ|X|แต่|คน|อื่น|อาจ|คิด|ต่าง|ออกไป",
"เรา|อยาก|เข้าใจ|ว่า|ทำไม|องค์ประกอบ|นั้น|จึง|X",
"คำอธิบาย|เดิม|ยัง|ไม่|ชัดเจน|ว่า|อะไร|ทำให้|มัน|X",
"ตัวอย่าง|ที่|มี|ลักษณะ|X|มัก|ถูก|นำ|มา|ประกอบ|การ|อธิบาย",
"ใน|บาง|กรณี|สิ่ง|ที่|ดู|X|อาจ|มี|ความหมาย|อีก|อย่าง",
"ถ้า|ผล|ออกมา|X|ก็|ต้อง|พิจารณา|สาเหตุ|อีกครั้ง",
"ผู้|สังเกต|หลาย|คน|อธิบาย|ลักษณะ|ของ|สิ่ง|นั้น|ว่า|X",
"แม้|สภาพ|โดยรวม|จะ|X|แต่|รายละเอียด|บางอย่าง|ยัง|ต่าง|กัน",
],
'adv':[
"เขา|พูด|X|ใน|ช่วง|ท้าย|ของ|การ|สนทนา",
"เรา|ควร|พิจารณา|เรื่อง|นี้|X|ก่อน|จะ|สรุป",
"ผู้|เข้าร่วม|ตอบ|คำถาม|X|แล้ว|จึง|อธิบาย|เหตุผล",
"ใน|บาง|สถานการณ์|คน|อาจ|แสดงออก|X",
"เธอ|เล่า|เรื่อง|เดียวกัน|X|ให้|คน|อื่น|ฟัง",
"ทีมงาน|ดำเนินการ|X|ตาม|เงื่อนไข|ที่|ได้|ตกลง|กัน|ไว้",
],
}
# Lexical categories: avoid proper nouns, function-word contexts, phrases.
posmap={'noun':'noun','verb':'verb','adj':'adj','adj_noun':'adj','adv':'adv'}
heads=collections.defaultdict(set)
for line in gzip.open(src,'rt'):
 r=json.loads(line);w=r.get('word','');pos=posmap.get(r.get('pos'))
 if r.get('lang_code')!='th' or pos is None or not 2<=len(w)<=24 or not re.fullmatch(r'[\u0E01-\u0E3A\u0E40-\u0E4E]+',w):continue
 heads[w].add(pos)
rng=random.Random(62026);data={'train':[],'diagnostic':[]};seen=set()
for w in sorted(heads):
 # Stable headword-group holdout only within this augmentation. Existing V5
 # corpora may know the word; exact-sentence dedup occurs at assembly.
 key=int.from_bytes(hashlib.sha256(w[:4].encode()).digest()[:4],'little')
 split='diagnostic' if key%20==0 else 'train'
 pos=sorted(heads[w])[key%len(heads[w])]
 ts=rng.sample(templates[pos],2 if split=='train' else 1)
 for template in ts:
  tokens=[w if x=='X' else x for x in template.split('|')];text=''.join(tokens)
  if text in seen:continue
  seen.add(text)
  data[split].append({'text':text,'tokens':tokens,'source':'authored-lexical-v6','weight':0.9})
for split,rows in data.items():
 p=OUT/f'lexical-{split}.jsonl';p.write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows))
 print(split,len(rows),sum(len(r['text']) for r in rows),hashlib.sha256(p.read_bytes()).hexdigest(),flush=True)
(OUT/'lexical-lineage.json').write_text(json.dumps({'source':'Thai Wiktionary via Kaikki/Wiktextract','sourceSha256':SHA,'sourceUrl':'https://kaikki.org/thwiktionary/raw-wiktextract-data.jsonl.gz','license':'CC BY-SA 4.0 (headword source; see V5 lex/NOTICE)','headwords':len(heads),'note':'POS-derived original templates, synthetic weak labels; no glosses/examples used. No benchmark text, predictions, or labels. Template/lexical diagnostics are not official dev or benchmark.'},indent=2))
