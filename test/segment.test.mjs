import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {segment,tokenize,analyzeSyllable,syllableBoundaries,FRAMES} from "../dist/index.js";
const cases=[
 ["กัดฟัน",["กัด","ฟัน"]],
 ["ประชาชน",["ประ","ชา","ชน"]],
 ["ฝากไว้หน้าบ้าน",["ฝาก","ไว้","หน้า","บ้าน"]],
 ["ไม่ต้องโทรก่อนส่ง",["ไม่","ต้อง","โทร","ก่อน","ส่ง"]],
 ["เบอร์โทรสำรอง",["เบอร์","โทร","สำ","รอง"]],
 ["ถ้าไม่อยู่ฝากร้าน",["ถ้า","ไม่","อยู่","ฝาก","ร้าน"]],
 ["ประเทศไทย",["ประ","เทศ","ไทย"]],
 ["เกลือ",["เกลือ"]],
 ["จันทร์",["จันทร์"]],
 ["ขอนแก่น",["ขอน","แก่น"]],
 ["ที่อยู่จัดส่ง",["ที่","อยู่","จัด","ส่ง"]],
 ["ร้านข้างบ้าน",["ร้าน","ข้าง","บ้าน"]],
];
for(const [input,gold] of cases)test(input,()=>assert.deepEqual(tokenize(input),gold));
test("single-syllable analysis preserves spelling morphology",()=>{
 const a=analyzeSyllable("เกลือ");
 assert.equal(a.onset,"กล");assert.equal(a.vowel,"เอือ");assert.equal(a.coda,null);
 assert.equal(analyzeSyllable("เก็บ").coda,"บ");
 assert.equal(analyzeSyllable("ไว้").tone,"้");
 assert.equal(analyzeSyllable("ศุกร์").silent,"ร์");
 assert.equal(analyzeSyllable("ประชาชน"),null);
 assert.equal(analyzeSyllable(""),null);
 assert.ok(FRAMES.length>=30);
});
test("mixed scripts, whitespace, punctuation, emoji, numbers are lossless",()=>{
 const input="📦 ส่ง 12/34 ม.๒ — LINE: test_1\nไว้หน้าบ้านค่ะ 😊ๆ";
 const spans=segment(input);
 assert.equal(spans.map(x=>x.text).join(""),input);
 assert.ok(spans.some(x=>x.kind==="other"&&x.text.includes("📦")));
 assert.ok(spans.some(x=>x.kind==="other"&&x.text.includes("12/34")));
 assert.ok(spans.some(x=>x.kind==="other"&&x.text.includes("ๆ")));
 let end=0;
 for(const span of spans){assert.equal(span.start,end);assert.equal(input.slice(span.start,span.end),span.text);assert.ok(span.end>span.start);end=span.end;}
 assert.equal(end,input.length);
});
test("unknown text is lossless and explicit",()=>{
 const s=segment("่่เ");
 assert.ok(s.some(x=>x.kind==="unknown"));
 assert.equal(s.map(x=>x.text).join(""),"่่เ");
});
test("empty string",()=>{assert.deepEqual(segment(""),[]);assert.deepEqual(tokenize(""),[])});
test("character offsets from Thai syllables only",()=>{
 assert.deepEqual(syllableBoundaries("ฝากไว้"),[3,6]);
 assert.deepEqual(syllableBoundaries("📦 ฝาก"),[6]);
});
test("deterministic lossless malformed and arbitrary input",()=>{
 let state=123456789;
 const alphabet=[..."กขคงจชญดตนบปมยรลวศสหอฮะัาำิีึืุูเแโใไ็่้๊๋์ๆฯ๐๑๙AB12!? \n💙🧪"];
 for(let repeat=0;repeat<300;repeat++){
  let input="";
  for(let n=0;n<1+(repeat%110);n++){state=(Math.imul(state,1664525)+1013904223)>>>0;input+=alphabet[state%alphabet.length]}
  const a=segment(input),b=segment(input);
  assert.deepEqual(a,b);
  assert.equal(a.map(x=>x.text).join(""),input);
  let at=0;
  for(const x of a){assert.equal(x.start,at);assert.equal(input.slice(x.start,x.end),x.text);assert.ok(x.end>x.start);at=x.end;}
 }
});
test("authored regression corpus: at least 95% exact; no forced pass on every ambiguous example",()=>{
 const cases=JSON.parse(fs.readFileSync(new URL("../bench/fixtures.json",import.meta.url)));
 let hit=0;
 for(const row of cases){const input=row.syllables.replaceAll("|","");const prediction=tokenize(input).join("|");
  if(prediction===row.syllables||(row.alternatives??[]).includes(prediction))hit++}
 assert.ok(hit/cases.length>=.95,`${hit}/${cases.length}`);
});

test("recognized onset clusters compete with spurious boundaries",()=>{
 assert.deepEqual(tokenize("ของมาถึงวันไหนครับ"),["ของ","มา","ถึง","วัน","ไหน","ครับ"]);
 assert.deepEqual(tokenize("บ้านอยู่ตรงข้ามร้านขายยา"),["บ้าน","อยู่","ตรง","ข้าม","ร้าน","ขาย","ยา"]);
 assert.deepEqual(tokenize("วันไหนมาส่งโทรก่อนนะ"),["วัน","ไหน","มา","ส่ง","โทร","ก่อน","นะ"]);
});
test("global span penalty is tunable; default preserves lossless offsets",()=>{
 const text="บ้านอยู่ตรงข้ามร้านขายยา";
 assert.deepEqual(tokenize(text),tokenize(text,{spanPenalty:6.5}));
 assert.ok(tokenize(text,{spanPenalty:2}).length>tokenize(text,{spanPenalty:6.5}).length);
 for(const spanPenalty of [0,2,5,7,24]){
  const raw="📦 "+text+" 12/34";
  const spans=segment(raw,{spanPenalty});
  assert.equal(spans.map(s=>s.text).join(""),raw);
  let at=0;
  for(const s of spans){assert.equal(s.start,at);assert.equal(raw.slice(s.start,s.end),s.text);at=s.end;}
  assert.equal(at,raw.length);
 }
 assert.deepEqual(tokenize(text,{strategy:"greedy",spanPenalty:0}),tokenize(text,{strategy:"greedy",spanPenalty:24}));
 for(const spanPenalty of [-1,25,Infinity,NaN])assert.throws(()=>segment(text,{spanPenalty}),RangeError);
});
test("new realistic chat development corpus",()=>{
 const rows=JSON.parse(fs.readFileSync(new URL("../bench/tuning-chat.json",import.meta.url)));
 for(const row of rows)assert.deepEqual(tokenize(row.text),row.syllables,row.text);
});

// General scoring improvements, not word-list exceptions.
test("balance coda attachment and following onsets",()=>{
 for(const [input,gold] of [["หน้ากล่อง",["หน้า","กล่อง"]],["ข้อความ",["ข้อ","ความ"]],["หรือเปล่า",["หรือ","เปล่า"]]])assert.deepEqual(tokenize(input),gold);
});

test("silent trailing vowels compete as structural candidates, not dictionary entries",()=>{
  const cases=[
    ["อุณหภูมิ",["อุณ","ห","ภูมิ"]],
    ["ลุ้นอุณหภูมิลดฮวบ",["ลุ้น","อุณ","ห","ภูมิ","ลด","ฮวบ"]],
    ["ภูมิใจ",["ภูมิ","ใจ"]],
    ["ภูมิศาสตร์",["ภู","มิ","ศาสตร์"]],
    ["ญาติ",["ญาติ"]],
    ["ธาตุ",["ธาตุ"]],
    ["อนุมัติ",["อ","นุ","มัติ"]],
    ["หมาดุ",["หมา","ดุ"]],
    ["มาดิ",["มา","ดิ"]],
    ["ดูสิ",["ดู","สิ"]],
    ["สาธุ",["สา","ธุ"]],
  ];
  for(const [text,tokens] of cases)assert.deepEqual(tokenize(text),tokens,text);
  const a=analyzeSyllable("ภูมิ");
  assert.equal(a.coda,"ม");assert.equal(a.silent,"ิ");
  assert.equal(analyzeSyllable("ธาตุ").silent,"ุ");
});

test("global scoring protects marked onsets and ordinary codas across boundaries",()=>{
  const pairs=[
    ["มีประตูกระจก",["มี","ประ","ตู","กระ","จก"]],
    ["ตีกลับ",["ตี","กลับ"]],
    ["มีกลิ่น",["มี","กลิ่น"]],
    ["ถุงขนม",["ถุง","ข","นม"]],
    ["ข้างห้องสมุด",["ข้าง","ห้อง","ส","มุด"]],
    ["จากถนน",["จาก","ถ","นน"]],
    ["ถ้าไม่อยู่ฝากร้าน",["ถ้า","ไม่","อยู่","ฝาก","ร้าน"]],
    ["มีคน",["มี","คน"]],
    ["อุณหภูมิลดฮวบ",["อุณ","ห","ภูมิ","ลด","ฮวบ"]]
  ];
  for(const [text,expected] of pairs){
    assert.deepEqual(tokenize(text),expected,text);
    assert.equal(segment(text).map(s=>s.text).join(""),text);
  }
});

test("tiny spelling priors resolve common ambiguous boundaries without forcing grammar",()=>{
  for(const [text,gold] of [
    ["รอรถ",["รอ","รถ"]],["ถ้ารถ",["ถ้า","รถ"]],["เหตุ",["เหตุ"]],
    ["ดูนก",["ดู","นก"]],["มีประตูกระจก",["มี","ประ","ตู","กระ","จก"]]
  ])assert.deepEqual(tokenize(text),gold,text);
  assert.deepEqual(tokenize("รอรถ",{lexicon:false}),["รอรถ"]);
  assert.deepEqual(tokenize("ถ้ารถ",{lexicon:false}),["ถ้ารถ"]);
  assert.deepEqual(tokenize("เหตุ",{lexicon:false}),["เห","ตุ"]);
  for(const text of ["รอรถ","📦 รอรถ 12/34","อุณหภูมิ","มีประตูกระจก","่่เ"]){
    assert.deepEqual(segment(text,{strategy:"greedy"}),segment(text,{strategy:"greedy",lexicon:false}));
    const spans=segment(text,{lexicon:true});
    assert.ok(spans.every(s=>s.kind!=="syllable"||analyzeSyllable(s.text)!==null));
    assert.equal(spans.map(s=>s.text).join(""),text);
  }
});

test("adjacent-spelling context fixes สามารถ without sacrificing independent รถ",()=>{
  for(const [text,gold] of [
    ["สามารถวางไว้ที่หน้าประตูได้เลยจ้า",["สา","มารถ","วาง","ไว้","ที่","หน้า","ประ","ตู","ได้","เลย","จ้า"]],
    ["ไม่สามารถรับของ",["ไม่","สา","มารถ","รับ","ของ"]],
    ["รถสามารถเข้าได้",["รถ","สา","มารถ","เข้า","ได้"]],
    ["รอรถส่งของ",["รอ","รถ","ส่ง","ของ"]],
    ["ถ้ารถ",["ถ้า","รถ"]],
    ["มีรถมารับ",["มี","รถ","มา","รับ"]],
    ["ประชาคม",["ประ","ชา","คม"]]
  ])assert.deepEqual(tokenize(text),gold,text);
  assert.deepEqual(tokenize("สามารถ",{context:false}),["สา","มา","รถ"]);
  assert.deepEqual(tokenize("สามารถ",{lexicon:false}),["สา","มารถ"]);
  assert.deepEqual(tokenize("รอรถ",{lexicon:false}),["รอรถ"]);
  for(const text of ["สามารถ","📦 สามารถวางไว้ 12/34","สา มารถ","รอรถ","่่เ","ประชาชน"]){
    assert.deepEqual(segment(text,{lexicon:false,context:true}),segment(text,{lexicon:false,context:false}));
    assert.deepEqual(segment(text,{strategy:"greedy",context:true}),segment(text,{strategy:"greedy",context:false}));
    const s=segment(text);assert.equal(s.map(x=>x.text).join(""),text);
    assert.ok(s.every(x=>x.kind!=="syllable"||analyzeSyllable(x.text)!==null));
  }
});
