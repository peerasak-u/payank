import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {segment as current} from '../dist/index.js';
import {candidates,THAI_SPELLING,ATTACHED_MARK,LEADING} from '../dist/phonology.js';
const baselinePath=resolve(process.argv[2]);
const {segment:base}=await import(pathToFileURL(baselinePath).href);
const load=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const hash=s=>createHash('sha256').update(s).digest('hex');
const convert=r=>({id:r.id??null,category:r.category??r.kind??'historical',text:r.text??r.syllables.replaceAll('|',''),golds:[Array.isArray(r.syllables)?r.syllables:r.syllables.split('|'),...(r.alternatives??[]).map(x=>x.split('|'))]});
const points=(s,t)=>{let p=0;return new Set(t.map(x=>p+=x.length).filter(i=>i<s.length&&THAI_SPELLING.test(s[i-1])&&THAI_SPELLING.test(s[i])))};
function evaluate(fn,r){
 const spans=fn(r.text),a=points(r.text,spans.map(x=>x.text));let at=0;const lossless=spans.every(x=>{const ok=x.start===at&&x.text===r.text.slice(x.start,x.end);at=x.end;return ok})&&at===r.text.length;
 const results=r.golds.map(g=>{if(g.join('')!==r.text)throw Error('bad reference');const b=points(r.text,g),fp=[...a].filter(x=>!b.has(x)).length,fn=[...b].filter(x=>!a.has(x)).length;return {tp:a.size-fp,fp,fn,exact:fp+fn===0}});
 const best=results.sort((a,b)=>a.fp+a.fn-b.fp-b.fn)[0];const unknown=spans.filter(x=>x.kind==='unknown').length;
 return {...best,lossless,unknown,recognizedExact:best.exact&&unknown===0,output:spans.map(x=>x.text).join('|')};
}
function benchmark(rows,includeText){
 const items=rows.map(convert).map(r=>({r,a:evaluate(base,r),b:evaluate(current,r)}));
 function agg(k,rs=items){let acc={records:rs.length,exact:0,tp:0,fp:0,fn:0,recognizedExact:0,unknown:0,lossless:0};for(const x of rs)for(const n of Object.keys(acc).filter(x=>x!=='records'))acc[n]+=Number(x[k][n]);return {...acc,f1:2*acc.tp/(2*acc.tp+acc.fp+acc.fn)}}
 function summary(rs){return {baseline:agg('a',rs),current:agg('b',rs),fixed:rs.filter(x=>!x.a.exact&&x.b.exact).length,regressed:rs.filter(x=>x.a.exact&&!x.b.exact).length,changed:rs.filter(x=>x.a.output!==x.b.output).length}}
 return {...summary(items),categories:Object.fromEntries([...new Set(items.map(x=>x.r.category))].map(k=>[k,summary(items.filter(x=>x.r.category===k))])),
 changes:items.filter(x=>x.a.output!==x.b.output).map(({r,a,b})=>({id:r.id,category:r.category,...includeText?{text:r.text,reference:r.golds[0].join('|'),baseline:a.output,current:b.output}:{},baselineExact:a.exact,currentExact:b.exact,baselineErrors:a.fp+a.fn,currentErrors:b.fp+b.fn}))};
}
function external(path,manifestName){
 const rows=JSON.parse(fs.readFileSync(path));const m=load(manifestName);
 if(rows.length!==m.samples.length)throw Error('manifest length');
 for(let i=0;i<rows.length;i++)if(rows[i].id!==m.samples[i].id||hash(rows[i].text)!==m.samples[i].sha256)throw Error('manifest mismatch');
 return rows;
}
const historicalNames=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60'];
const historical=Object.fromEntries(historicalNames.map(n=>[n,benchmark(load(n),true)]));
const oldShipping=load('round5-shipping-200');
const devNews=external(process.argv[3],'round5-news-manifest');
const freshNews=external(process.argv[4],'round6-news-manifest');
const fresh=load('round6-sealed-100');
if(fresh.length!==100||freshNews.length!==100)throw Error('sealed lengths');
const develShip=benchmark(oldShipping,true),develNews=benchmark(devNews,false),sealedShip=benchmark(fresh,true),sealedNews=benchmark(freshNews,false);
const proxy=process.argv.slice(5).flatMap(p=>JSON.parse(fs.readFileSync(p)));
const proxyResult=proxy.length?benchmark(proxy,false):null;
// Reachability oracle on round5-shipping, separately from accuracy.
let recognized=0,fallbackOnly=0,missReach=0,missNo=0;
const oldMiss=new Set(load('results-round5-400').shipping.failures.map(x=>x.id));
for(const r of oldShipping){const gold=points(r.text,r.syllables);let full=true,any=true,start=0;
 while(start<r.text.length){const thai=THAI_SPELLING.test(r.text[start]);let end=start+1;while(end<r.text.length&&THAI_SPELLING.test(r.text[end])===thai)end++;
 if(thai){const run=r.text.slice(start,end);let i=0;
 for(const target of [...gold].filter(p=>p>start&&p<end).map(p=>p-start).concat(run.length)){
 if(!candidates(run,i).some(c=>c.end===target)){full=false;let f=i+1;if(LEADING.test(run[i]??"")&&/[ก-ฮ]/u.test(run[f]??""))f++;while(f<run.length&&ATTACHED_MARK.test(run[f]??""))f++;if(f!==target)any=false}i=target}}
 start=end}recognized+=full;fallbackOnly+=any&&!full;if(oldMiss.has(r.id)){missReach+=full;missNo+=!any}}
const timing={baseline:[],current:[]};
const fullText="ฝากไว้หน้าบ้านนะคะ ถ้าไม่มีคนอยู่โทรก่อนส่ง ทางเข้าด้านหลังร้านมีประตูกระจก ขอบคุณค่ะ ".repeat(20).slice(0,500);
for(let i=0;i<30;i++){base(fullText);current(fullText)}
for(let i=0;i<200;i++)for(const [k,f] of (i%2?[['current',current],['baseline',base]]:[['baseline',base],['current',current]])){let t=performance.now();f(fullText);timing[k].push(performance.now()-t)}
const stats=Object.fromEntries(Object.entries(timing).map(([k,t])=>{t.sort((a,b)=>a-b);return [k,{samples:t.length,medianMs:t[Math.floor(t.length*.5)],p95Ms:t[Math.floor(t.length*.95)]}]}));
const size=dir=>gzipSync(Buffer.concat(['index.js','phonology.js'].map(n=>fs.readFileSync(join(dir,n))))).length;
console.log(JSON.stringify({baselineCommit:'ec1196ca8d989c9085db9e62ffa4b9986a14c68e',runtime:process.version,historical,develShip,develNews,sealedShip,sealedNews,proxy:proxyResult,oracle:{recognized,fallbackOnly,missReach,missNo},sizeGzip:{baseline:size(dirname(baselinePath)),current:size(new URL('../dist/',import.meta.url).pathname)},timing:stats,sealedHashes:{shipping:hash(fs.readFileSync(new URL('round6-sealed-100.json',import.meta.url))),newsManifest:hash(fs.readFileSync(new URL('round6-news-manifest.json',import.meta.url))) }},null,2));
