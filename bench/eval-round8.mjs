import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {segment as current} from '../dist/index.js';
import {THAI_SPELLING} from '../dist/phonology.js';
const basePath=resolve(process.argv[2]),{segment:base}=await import(pathToFileURL(basePath).href);
const local=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const ext=n=>{const b=fs.readFileSync(join(process.argv[3],n+'.json')),m=local('round8-news-manifest');if(createHash('sha256').update(b).digest('hex')!==m.splits[n].sha256)throw Error('external split mismatch');return JSON.parse(b)};
const points=(text,parts)=>{let i=0;return new Set(parts.map(p=>i+=p.length).filter(i=>i<text.length&&THAI_SPELLING.test(text[i-1])&&THAI_SPELLING.test(text[i])))};
function evaluate(fn,r){const gold=Array.isArray(r.syllables)?r.syllables:r.syllables.split('|'),text=r.text??gold.join(''),s=fn(text),p=points(text,s.map(x=>x.text));let at=0;const lossless=s.every(x=>{const ok=x.start===at&&x.text===text.slice(x.start,x.end);at=x.end;return ok})&&at===text.length;
if(gold.join('')!==text)throw Error('invalid gold');const b=[gold,...(r.alternatives??[]).map(x=>x.split('|'))].map(g=>{const q=points(text,g),tp=[...p].filter(i=>q.has(i)).length;return {tp,fp:p.size-tp,fn:q.size-tp}}).sort((a,b)=>a.fp+a.fn-b.fp-b.fn)[0];return {...b,exact:b.fp+b.fn===0,lossless,unknown:s.filter(x=>x.kind==='unknown').length,output:s.map(x=>x.text).join('|')}}
function evalSet(rows,showText){const records=rows.map(r=>({r,a:evaluate(base,r),b:evaluate(current,r),off:evaluate(t=>current(t,{context:false}),r)}));function sum(k){let tp=0,fp=0,fn=0,exact=0,lossless=0,unknown=0;for(const r of records){const x=r[k];tp+=x.tp;fp+=x.fp;fn+=x.fn;exact+=x.exact;lossless+=x.lossless;unknown+=x.unknown}return {n:records.length,exact,f1:2*tp/(2*tp+fp+fn),tp,fp,fn,lossless,unknown}}
return {baseline:sum('a'),current:sum('b'),unigramOnly:sum('off'),fixed:records.filter(x=>!x.a.exact&&x.b.exact).length,regressed:records.filter(x=>x.a.exact&&!x.b.exact).length,ablationIdentical:records.every(x=>x.a.output===x.off.output),changes:records.filter(x=>x.a.output!==x.b.output).map(({r,a,b})=>({id:r.id,oldExact:a.exact,newExact:b.exact,...showText?{reference:Array.isArray(r.syllables)?r.syllables.join('|'):r.syllables,baseline:a.output,current:b.output}:{}}))}}
const names=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60','round5-shipping-200','round6-sealed-100','round7-shipping-100','round7-reserve-80','round8-shipping-100'];
const result=Object.fromEntries(names.map(n=>[n,evalSet(local(n),true)]));result.newsDev=evalSet(ext('dev'),false);result.newsTest=evalSet(ext('test'),false);result.newsReserve=evalSet(ext('reserve'),false);result.newsFresh=evalSet(ext('fresh'),false);
const size=(dir,files)=>gzipSync(Buffer.concat(files.map(n=>fs.readFileSync(join(dir,n+'.js'))))).length;
result.size={baseline:size(dirname(basePath),['index','phonology','lexicon']),current:size(new URL('../dist/',import.meta.url).pathname,['index','phonology','lexicon','context'])};
const timing={baseline:[],current:[]},t='ฝากไว้หน้าบ้านนะคะ ถ้าไม่มีคนอยู่โทรก่อนส่ง ทางเข้าด้านหลังร้านมีประตูกระจก ขอบคุณค่ะ '.repeat(20).slice(0,500);
for(let i=0;i<30;i++){base(t);current(t)}
for(let i=0;i<200;i++)for(const [k,f] of i%2?[['current',current],['baseline',base]]:[['baseline',base],['current',current]]){const s=performance.now();f(t);timing[k].push(performance.now()-s)}
result.timing=Object.fromEntries(Object.entries(timing).map(([k,v])=>{v.sort((a,b)=>a-b);return [k,{samples:v.length,medianMs:v[100],p95Ms:v[190]}]}));
console.log(JSON.stringify(result,null,2));
