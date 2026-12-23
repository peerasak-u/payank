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
