"""A5 context guards, independently blind-QA approved by B. T11 train only.
No raw text in audit manifests. No edits to T11 or existing models.
"""
import json,re,collections,hashlib,pathlib
R=[
('national_team',r'(?:(?:ฟุตบอล|วอลเลย์บอล|บาสเกตบอล|นักกีฬา|นักฟุตบอล|นักเตะ|ผู้เล่น|นักวอลเลย์บอล|นักบาสเกตบอล)(ทีมชาติ)|(ทีมชาติ)(?=ไทย|ญี่ปุ่น|เกาหลีใต้|อังกฤษ|ฝรั่งเศส|เยอรมนี|สหรัฐ|ออสเตรเลีย|บราซิล|อาร์เจนตินา|จีน|อินเดีย|สเปน|โปรตุเกส|อิตาลี|เวียดนาม|มาเลเซีย|อินโดนีเซีย|ชาย|หญิง))',[]),
('participate',r'(เข้าร่วม)(?=การ(?:แข่งขัน|ประชุม|ชุมนุม|อบรม)|แข่งขัน|ประชุม|กิจกรรม|โครงการ|พิธี|งาน|ทีม|กลุ่ม|รายการ)',[]),
('domain',r'(?<!เส้น)(?<!แนว)(?<!ช่อง)(?<!หน)(?<!วิถี)(ทางการ(?:แพทย์|เมือง|ศึกษา|ทหาร|เกษตร|เงิน|ค้า|บิน|บัญชี|ธนาคาร|คมนาคม|ขนส่ง))',[len('ทาง')]),
('travel',r'(เดินทาง)(?=โดย|ด้วย|กลับ|ถึง|ข้าม|จาก|ต่อ|ผ่าน|ออก|(?:ไป|มา)(?:จาก|ยัง|ถึง|ที่|จังหวัด|ประเทศ|กรุง|เมือง|สนามบิน|ประชุม|ทำงาน|ศึกษา|ท่องเที่ยว|พัก|หา|เยี่ยม|อบรม|เรียน|แข่งขัน|เพื่อ))',[]),
('recruit',r'(?:(?:เปิด|ปิด)(รับสมัคร)|(รับสมัคร)(?=นักเรียน|นักศึกษา|พนักงาน|งาน|สมาชิก|ผู้สมัคร|อาสาสมัคร))',[]),
('head_office',r'(สำนักงานใหญ่)(?=ตั้งอยู่|อยู่ที่|ของ|แห่ง|ใน|ที่)',[]),
('income',r'(?<!แต่ละ)(?<!หลาย)(?<!ทุก)(รายได้)(?=จาก|ของ|ต่อ|รวม|สุทธิ|เฉลี่ย|เพิ่ม|ลด)',[]),
('river',r'(?:(?:ริม|ฝั่ง|ข้าม|ปาก|ลุ่ม|บริเวณ)(แม่น้ำ)|(แม่น้ำ)(?=โขง|มูล|เจ้าพระยา|ปิง|วัง|ยม|น่าน|ชี|กก|ท่าจีน|แม่กลอง|บางปะกง|ป่าสัก|สาละวิน|แคว|ไนล์|คงคา|อเมซอน|ดานูบ|ยางซี|ฮวงโห))',[]),
('rail',r'(?:(?:ขบวน|สถานี|ขึ้น|นั่ง|ลง|รอ|ทาง|ตั๋ว)(รถไฟ)(?!ฟ้า|หน้า)|(รถไฟ)(?=สาย|ขบวน|สถานี|โดยสาร))',[]),
('rail_electric',r'(รถไฟฟ้า)(?=สาย|ใต้ดิน|บีทีเอส|ของ|สถานี)',[]),
('number_marker',r'(?<!หมาย)(เลขที่)(?=[\s]*[0-9๐-๙])',[]),
('launch_official',r'(เปิดตัวอย่างเป็นทางการ)',[len('เปิดตัว'),len('เปิดตัวอย่าง')]),
('mobile_phone',r'โทรศัพท์(มือถือ)',[]),
('since_time',r'(ตั้งแต่)(?=วันที่|วัน|ปี|เดือน|เวลา|พ\.ศ\.|ค\.ศ\.|[0-9๐-๙])',[]),
]
P=pathlib.Path(__file__).resolve().parent; root=P.parent
raw=(root/'quality-t11/train.jsonl').read_bytes();basehash=hashlib.sha256(raw).hexdigest();assert basehash=='146e870ffe6b1738a329439bdf1e51d7c3e0132ca554779f936352023f158742';rows=[json.loads(l)for l in raw.splitlines()];assert len(rows)==35911
compiled=[(n,re.compile(p),d)for n,p,d in R];summ={n:collections.Counter()for n,_,_ in R};samples=collections.defaultdict(list);by=collections.defaultdict(collections.Counter);proposals=[];allrows=set();allcuts=collections.defaultdict(set);out=[]
def legal(s,k):
 thai=lambda c:'\u0e01'<=c<='\u0e3a' or '\u0e40'<=c<='\u0e4e'
 return not(k>0 and k<len(s) and thai(s[k-1]) and thai(s[k]) and (s[k] in 'ัิีึืฺุู็่้๊๋์ํ๎' or s[k-1] in 'เแโใไ'))
for i,r in enumerate(rows):
 s=r['text'];ts=r['tokens'];assert ''.join(ts)==s;source=r['source']
 offsets=[0]
 for ch in s:offsets.append(offsets[-1]+(2 if ord(ch)>0xffff else 1))
 inv={v:j for j,v in enumerate(offsets)}
 cut={0};p=0
 for w in ts:p+=len(w);cut.add(p)
 orig=set(cut);vs=set(r.get('verifiedCuts',[]));matches=[]
 for name,pat,desired in compiled:
  c=summ[name]
  for m in pat.finditer(s):
   a,b=next(m.span(k)for k in range(1,m.lastindex+1)if m.group(k));c['raw']+=1
   h=hashlib.sha256(s.encode()).hexdigest();h2=hashlib.sha256((name+'|'+s+'|'+str(a)).encode()).hexdigest();samples[name].append((h2,{'row_index':i,'text_sha256':h,'span_utf16':[offsets[a],offsets[b]]}))
   target={a+x for x in desired};present={k for k in orig if a<k<b}
   if present==target:c['already']+=1;continue
   if a not in orig or b not in orig:c['unaligned']+=1;continue
   if r.get('qualityReviewed'):c['reviewed_skip']+=1;continue
   if name=='income' and i==15636:c['qa_abstain']+=1;continue
   add={offsets[k]for k in target-present};rem={offsets[k]for k in present-target}
   if (add|rem)&vs:c['verified_skip']+=1;continue
   if any(not(a<k<b) or not legal(s,k)for k in target-present):c['illegal']+=1;continue
   matches.append((name,a,b,h,add,rem))
 for j,(name,a,b,h,add,rem) in enumerate(matches):
  c=summ[name]
  if any(j!=k and not (b<=x or a>=y)for k,(_,x,y,_,_,_)in enumerate(matches)):c['overlap_skip']+=1;continue
  c['eligible']+=1;c['remove_cuts']+=len(rem);c['add_cuts']+=len(add);by[source]['eligible']+=1;by[source]['cut_changes']+=len(add|rem);allrows.add(i);allcuts[i].update(add|rem)
  cut.difference_update(inv[x]for x in rem);cut.update(inv[x]for x in add)
  proposals.append({'rule':name,'row_index':i,'text_sha256':h,'span_utf16':[offsets[a],offsets[b]],'add_utf16':sorted(add),'remove_utf16':sorted(rem)})
 if cut!=orig:
  assert not r.get('qualityReviewed');pts=sorted(cut);r['tokens']=[s[a:b]for a,b in zip(pts,pts[1:])];assert ''.join(r['tokens'])==s
  changed={offsets[x]for x in orig^cut};assert not changed&vs and changed==allcuts[i];r['verifiedCuts']=sorted(vs|changed)
 out.append(r)
blob=''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n'for r in out).encode()
digest=hashlib.sha256(blob).hexdigest();assert digest=='8b1d4a13d69c6d6037c4ac7d74d5b315730f565f48184febd683fd7281ee7a95'
candidate_blob=json.dumps(proposals,ensure_ascii=False,separators=(',',':')).encode();assert hashlib.sha256(candidate_blob).hexdigest()=='8bee0f6759a02bd6ca651abaa64213e010ff1888dfe621210ee89867f74c33c4'
# Exact source/order/text/untouched fields invariant. Only token arrays and verifiedCuts may differ.
for before,after in zip(map(json.loads,raw.splitlines()),out):
 assert all(before.get(k)==after.get(k)for k in set(before)|set(after) if k not in ('tokens','verifiedCuts'))
 assert not(before.get('qualityReviewed') and before!=after)
report={'baseSha256':basehash,'sha256':digest,'rows':len(out),'bytes':len(blob),'proposals':len(proposals),'changedRows':len(allrows),'cutChanges':sum(map(len,allcuts.values())),'candidateSha256':hashlib.sha256(candidate_blob).hexdigest(),'rules':summ,'bySource':by,'sampleIds':{n:[x for _,x in sorted(samples[n])[:8]]for n in summ},'blindQaApproved':True,'excluded':['causative','next_enum','aux_receive','income rule on typo row15636'],'notes':'A5 context guards, B blind independent QA. Train-only. Exact outer alignment, no qualityReviewed edits, no verifiedCuts changes except adding newly verified offsets. Overlaps abstained. No model outputs/official/hidden data used.'}
(P/'train.jsonl').write_bytes(blob)
(P/'rules-proposed.json').write_text(json.dumps([{'name':n,'regex':p,'targetInteriorCodepointCuts':d}for n,p,d in R],ensure_ascii=False,indent=2))
(P/'rules-proposed.candidates.json').write_bytes(candidate_blob)
(P/'rules-proposed.aggregate.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
(P/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({k:report[k]for k in ['baseSha256','sha256','rows','bytes','proposals','changedRows','cutChanges','candidateSha256','bySource']},ensure_ascii=False))
