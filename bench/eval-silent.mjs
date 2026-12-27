import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import {segment as current} from '../dist/index.js';
const baselinePath=resolve(process.argv[2]);
const {segment:baseline}=await import(pathToFileURL(baselinePath).href);
const load=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const Thai=/[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
function points(s,t){let pos=0;return new Set(t.map(x=>pos+=x.length).filter(p=>p<s.length&&Thai.test(s[p-1])&&Thai.test(s[p])))}
function evaluate(fn,r) {
 const spans=fn(r.text);const pred=points(r.text,spans.map(x=>x.text));
 let at=0;const lossless=spans.every(x=>{const ok=x.start===at&&r.text.slice(x.start,x.end)===x.text;at=x.end;return ok})&&at===r.text.length;
 const alternatives=[r.gold,...(r.alts??[])];
 const result=alternatives.map(gold=>{
  if(gold.join('')!==r.text)throw Error('Invalid gold');
  const b=points(r.text,gold);let tp=0,fp=0,fn=0;
  for(const p of pred)if(b.has(p))tp++;else fp++;
  for(const p of b)if(!pred.has(p))fn++;
  return {tp,fp,fn,exact:fp+fn===0};
 }).sort((a,b)=>a.fp+a.fn-b.fp-b.fn)[0];
 return {...result,lossless,unknown:spans.filter(x=>x.kind==='unknown').length,actual:spans.map(x=>x.text).join('|')};
}
function benchmark(rows){
 const outputs=rows.map(r=>({r,a:evaluate(baseline,r),b:evaluate(current,r)}));
 function agg(key){const acc={exact:0,tp:0,fp:0,fn:0,unknown:0,lossless:0};
 for(const x of outputs)for(const y of Object.keys(acc))acc[y]+=Number(x[key][y]);return {...acc,f1:2*acc.tp/(2*acc.tp+acc.fp+acc.fn)}}
 return {records:rows.length,baseline:agg('a'),current:agg('b'),fixed:outputs.filter(x=>!x.a.exact&&x.b.exact).length,regressed:outputs.filter(x=>x.a.exact&&!x.b.exact).length,
 changed:outputs.filter(x=>x.a.actual!==x.b.actual).map(x=>({text:x.r.text,gold:x.r.gold.join('|'),baseline:x.a.actual,current:x.b.actual}))}
}
function targeted(name){
 const rows=load(name);let a=0,b=0,fixed=0,regressed=0;let changed=[];
 for(const r of rows){
  const target=fn=>fn(r.text).filter(x=>x.end>r.start&&x.start<r.end).map(x=>x.text).join('|');
  const x=target(baseline),y=target(current),z=r.expected.join('|');
  a+=x===z;b+=y===z;fixed+=x!==z&&y===z;regressed+=x===z&&y!==z;
  if(x!==y)changed.push({text:r.text,expected:z,baseline:x,current:y});
 }
 return {records:rows.length,baseline:a,current:b,fixed,regressed,changed};
}
const datasets=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60'];
const convert=r=>({text:r.text??r.syllables.replaceAll('|',''),gold:Array.isArray(r.syllables)?r.syllables:r.syllables.split('|'),alts:(r.alternatives??[]).map(x=>x.split('|'))});
const regression=Object.fromEntries(datasets.map(n=>[n,benchmark(load(n).map(convert))]));
const external=process.argv.slice(3).flatMap(p=>JSON.parse(fs.readFileSync(p)).map(convert));
const sample='ฝากไว้หน้าบ้านนะคะ ถ้าไม่มีคนอยู่โทรก่อนส่ง เบอร์โทรสำรอง 0812345678 ทางเข้าด้านหลังร้าน ขอบคุณค่ะ อุณหภูมิลดฮวบ';
const input=sample.repeat(20).slice(0,500);
const times={baseline:[],current:[]};
for(let i=0;i<30;i++){baseline(input);current(input)}
for(let i=0;i<200;i++)for(const [n,f] of (i%2?[['current',current],['baseline',baseline]]:[['baseline',baseline],['current',current]])){
 const t=performance.now();f(input);times[n].push(performance.now()-t);
}
const timing=Object.fromEntries(Object.entries(times).map(([k,t])=>{t.sort((a,b)=>a-b);return [k,{samples:t.length,medianMs:t[Math.floor(t.length*.5)],p95Ms:t[Math.floor(t.length*.95)]}]}));
const bytes=dir=>gzipSync(Buffer.concat(['index.js','phonology.js'].map(n=>fs.readFileSync(join(dir,n))))).length;
console.log(JSON.stringify({runtime:process.version,dev:targeted('silent-vowel-dev'),sealed:targeted('silent-vowel-sealed'),regression,external:external.length?benchmark(external):null,sizeGzip:{baseline:bytes(dirname(baselinePath)),current:bytes(new URL('../dist/',import.meta.url).pathname)},timing,hashes:Object.fromEntries(['silent-vowel-dev','silent-vowel-sealed'].map(n=>[n,createHash('sha256').update(fs.readFileSync(new URL(n+'.json',import.meta.url))).digest('hex')]))},null,2));
