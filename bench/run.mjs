import fs from "node:fs";
import vm from "node:vm";
import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import { segment, analyzeSyllable } from "../dist/index.js";

const args = process.argv.slice(2);
const externalFiles = args.filter(x=>!x.startsWith("--"));
const fixtures = JSON.parse(fs.readFileSync(new URL("./fixtures.json",import.meta.url)));
const cases=fixtures.map(f=>({kind:f.kind,text:f.syllables.replaceAll("|",""),tokens:f.syllables.split("|"),alts:(f.alternatives??[]).map(x=>x.split("|"))}));
const Thai=/[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
function boundaries(text,tokens) {
  const points=new Set();let n=0;
  for(const token of tokens){
    n+=token.length;
    if(n<text.length&&Thai.test(text[n-1])&&Thai.test(text[n]))points.add(n);
  }
  return points;
}
function accuracy(rows,strategy) {
  let tp=0, fp=0, fn=0, exact=0, unknown=0, skip=0, invalid=0;
  const per={};
  for(const row of rows){
    if(row.tokens.join("")!==row.text){skip++;continue}
    const spans=segment(row.text,{strategy});const actual=spans.map(x=>x.text);
    if(actual.join("")!==row.text)invalid++;
    unknown+=spans.filter(x=>x.kind==="unknown").length;
    const pred=boundaries(row.text,actual);
    const score=gold=>{const g=boundaries(row.text,gold);return {tp:[...pred].filter(x=>g.has(x)).length,fp:[...pred].filter(x=>!g.has(x)).length,fn:[...g].filter(x=>!pred.has(x)).length}};
    const ref=[row.tokens,...(row.alts??[])].filter(x=>x.join("")===row.text).map(score).sort((a,b)=>(a.fp+a.fn)-(b.fp+b.fn))[0];
    if(ref.fp+ref.fn===0)exact++;
    tp+=ref.tp;fp+=ref.fp;fn+=ref.fn;
    const p=per[row.kind]??={n:0,exact:0};p.n++;if(ref.fp+ref.fn===0)p.exact++;
  }
  const p=tp/(tp+fp||1),r=tp/(tp+fn||1);
  return {records:rows.length-skip,skipped:skip,invalid,unknown,exact,precision:p,recall:r,f1:2*p*r/(p+r||1),perKind:per,tp,fp,fn};
}
function speed(rows,strategy){
  const inputs=rows.map(x=>x.text).filter(x=>x.length);
  for(let i=0;i<3;i++)for(const text of inputs)segment(text,{strategy});
  const times=[];let chars=0;
  const start=performance.now();
  for(let i=0;i<20;i++)for(const text of inputs){
    const t=performance.now();segment(text,{strategy});times.push(performance.now()-t);chars+=text.length;
  }
  const elapsed=performance.now()-start;
  times.sort((a,b)=>a-b);
  return {samples:times.length,medianMs:times[Math.floor(times.length*0.5)],p95Ms:times[Math.floor(times.length*0.95)],charsPerSecond:Math.round(chars/elapsed*1000)};
}
const sample="ฝากไว้หน้าบ้านนะคะ ถ้าไม่มีคนอยู่โทรก่อนส่ง เบอร์โทรสำรอง 0812345678 ทางเข้าด้านหลังร้าน ขอบคุณค่ะ";
const longInputs=[200,500,2000].map(size=>({kind:"stress",text:sample.repeat(Math.ceil(size/sample.length)).slice(0,size)}));
const metrics={runtime:process.version,stress:Object.fromEntries(longInputs.map(row=>[row.text.length,speed([row],"global")])) ,authored:{global:accuracy(cases,"global"),greedy:accuracy(cases,"greedy")},timing:{global:speed(cases,"global"),greedy:speed(cases,"greedy")}};
if(externalFiles.length){
  const external=externalFiles.flatMap(p=>JSON.parse(fs.readFileSync(p)).map(x=>({kind:"external-social",text:x.text,tokens:x.syllables})));
  metrics.external={global:accuracy(external,"global"),greedy:accuracy(external,"greedy"),timing:speed(external,"global")};
}
// Original Payank implements only single-spelling analysis, not segmentation.
// Measure whether each accepts the same known spelling and the speed of that
// operation, independently of segmentation accuracy.
const context=vm.createContext({});vm.runInContext(fs.readFileSync(new URL("../js/wordy.js",import.meta.url),"utf8"),context);
const known=[...new Set(cases.flatMap(x=>x.tokens))];
let old=0,newCount=0,legacyThrows=0;
let t=performance.now();
for(const token of known)try{if(context.analyze(token).pattern)old++}catch{legacyThrows++}
const oldMs=(performance.now()-t)/known.length;
t=performance.now();for(const token of known)if(analyzeSyllable(token))newCount++;
metrics.recognition={uniqueSpellings:known.length,legacyAccepted:old,legacyThrows,modernAccepted:newCount,legacyMeanMs:oldMs,modernMeanMs:(performance.now()-t)/known.length};
const files=["index.js","phonology.js"].map(x=>fs.readFileSync(new URL("../dist/"+x,import.meta.url)));
metrics.runtimeSize={rawBytes:files.reduce((a,b)=>a+b.length,0),gzipBytes:gzipSync(Buffer.concat(files)).length};
console.log(JSON.stringify(metrics,null,2));
