import fs from 'node:fs';import {load,ids,verify,predictAll,oracle} from './model.mjs';import {pack} from './pack.mjs';import {pathToFileURL} from 'node:url';
verify();
const read=n=>fs.readFileSync(n,'utf8').trim().split('\n').map(JSON.parse);
const rows=read('data/sealed-v3.jsonl'),right=read('data/sealed-right.jsonl'),train=read('data/train.jsonl').map(x=>x.text).join('\n');
const models=ids.map(load),v3=models.filter(x=>!['v2','intl'].includes(x.id));
function bounds(tokens){let n=0,b=new Set([0]);for(const t of tokens){n+=t.length;b.add(n)}return b}
function gold(x){let n=x.start,b=new Set([n]);for(const t of x.target.split('|')){n+=t.length;b.add(n)}return b}
const result={};
for(const [name,cases] of [['preFit',rows],['rightOnly',right]]){
 const scores={};
 for(const m of models){
  const by={},pair=new Map;let correct=0,unseenN=0,unseenCorrect=0,covered=0;
  const details=[];
  for(const x of cases){const p=m.predict(x.text),b=bounds(p),g=gold(x);if(p.join('')!==x.text)throw Error('nonlossless');
   const extra=[...b].filter(i=>i>x.start&&i<x.end&&!g.has(i)),missing=[...g].filter(i=>!b.has(i)),ok=!extra.length&&!missing.length;
   const unseen=!train.includes(x.target.replaceAll('|',''));correct+=ok;unseenN+=unseen;unseenCorrect+=unseen&&ok;
   const cat=by[x.category]??={n:0,correct:0,falseMerge:0,falseSplit:0,unseenN:0,unseenCorrect:0};
   cat.n++;cat.correct+=ok;cat.falseMerge+=missing.length>0;cat.falseSplit+=extra.length>0;cat.unseenN+=unseen;cat.unseenCorrect+=unseen&&ok;
   if(x.pair){const a=pair.get(x.pair)||[];a.push(ok);pair.set(x.pair,a)}
   if(m.id==='gap'){const o=oracle(x.text,m);covered+=[...g].every(i=>o.has(i))&&x.target.split('|').every(t=>t.length<=24)}
   details.push({category:x.category,text:x.text,target:x.target,pred:p,ok,unseen});
  }
  scores[m.id]={n:cases.length,correct,unseenN,unseenCorrect,pairs:[...pair.values()].filter(a=>a.length===2&&a.every(Boolean)).length,pairTotal:pair.size,categories:by,...m.id==='gap'?{oracle:covered}:{},details};
  console.log(name,m.id,JSON.stringify({...scores[m.id],details:undefined}))
 }
 result[name]=scores
}
for(const x of [...rows,...right]){const p=predictAll(x.text,v3);for(const m of v3)if(JSON.stringify(p[m.id])!==JSON.stringify(m.predict(x.text)))throw Error('shared predictor mismatch')}
fs.writeFileSync('models/results-diagnostic.json',JSON.stringify(result,null,2));
// Interleaved latency harness using actual assembled inference payload.
const text=rows.map(x=>x.text).join(' '),inputs=Array.from({length:60},(_,i)=>{const a=(i*107)%(text.length-500);return text.slice(a,a+500)});
const perf=[];
for(const m of models){
 let predict=m.predict,rawBytes=m.id==='v2'?557384:null,gzipBytes=m.id==='v2'?246383:null;
 if(v3.includes(m)){
  const dir='payload/'+m.id,p=pack(m.id,dir);rawBytes=p.rawBytes;gzipBytes=p.gzipBytes;
  const pp=await import(pathToFileURL(process.cwd()+'/'+dir+'/node-loader.mjs'));
  predict=pp.tokenize;if(JSON.stringify(predict(inputs[0]))!==JSON.stringify(m.predict(inputs[0])))throw Error('payload mismatch')
 }
 perf.push({id:m.id,predict,rawBytes,gzipBytes,samples:[]})
}
for(let i=0;i<16;i++)for(const m of perf)m.predict(inputs[i]);global.gc?.();
for(let i=0;i<inputs.length;i++)for(let j=0;j<perf.length;j++){
 const m=perf[(i+j)%perf.length],a=performance.now(),p=m.predict(inputs[i]);m.samples.push(performance.now()-a);if(p.join('')!==inputs[i])throw Error('perf not lossless')
}
const latency={};
for(const m of perf){m.samples.sort((a,b)=>a-b);latency[m.id]={rawBytes:m.rawBytes,gzipBytes:m.gzipBytes,p50Ms:m.samples[29],p95Ms:m.samples[56],iterations:60};console.log('perf',m.id,latency[m.id])}
fs.writeFileSync('models/results-perf.json',JSON.stringify({method:'60 interleaved 500 UTF16-character inputs/model, 16 warmups; actual minimal payload; shared Linux cloud, not Apple hardware.',models:latency},null,2));
