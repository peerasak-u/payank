import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
import {load,ids,verify} from './model.mjs';import {pack} from './pack.mjs';
verify();
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const rows=read('data/sealed-v4.jsonl'),train=read('data/train.jsonl').map(x=>x.text).join('\n');
const prevPath=process.env.V3_MODEL_DIR||'../wordseg-v3';
const prev=await import(pathToFileURL(path.resolve(prevPath,'model.mjs')));prev.verify();
const seg=new Intl.Segmenter('th',{granularity:'word'});
const models=[{id:'v2',predict:prev.load('v2').predict},{id:'v3-gap',predict:prev.load('gap').predict},{id:'intl',predict:t=>[...seg.segment(t)].map(x=>x.segment)},...ids.map(id=>({id,predict:load(id).tokenize}))];
function bounds(tokens){let n=0,b=new Set([0]);for(const t of tokens){n+=t.length;b.add(n)}return b}
function gold(x){let n=x.start,b=new Set([n]);for(const t of x.target.split('|')){n+=t.length;b.add(n)}return b}
const scores={};
for(const m of models){
 const by={},pairs=new Map,details=[];let correct=0,unseenN=0,unseenCorrect=0;
 for(const r of rows){const p=m.predict(r.text),b=bounds(p),g=gold(r);if(p.join('')!==r.text)throw Error('not lossless');
  const extra=[...b].filter(i=>i>r.start&&i<r.end&&!g.has(i)),missing=[...g].filter(i=>!b.has(i)),ok=!extra.length&&!missing.length;
  const unseen=!train.includes(r.target.replaceAll('|',''));correct+=ok;unseenN+=unseen;unseenCorrect+=unseen&&ok;
  const cat=by[r.category]??={n:0,correct:0,falseMerge:0,falseSplit:0,unseenN:0,unseenCorrect:0};cat.n++;cat.correct+=ok;cat.falseMerge+=missing.length>0;cat.falseSplit+=extra.length>0;cat.unseenN+=unseen;cat.unseenCorrect+=unseen&&ok;
  if(r.pair){const a=pairs.get(r.pair)||[];a.push(ok);pairs.set(r.pair,a)}
  details.push({category:r.category,text:r.text,target:r.target,pred:p,ok,unseen})
 }
 scores[m.id]={n:rows.length,correct,unseenN,unseenCorrect,rightPairs:[...pairs.values()].filter(a=>a.length===2&&a.every(Boolean)).length,pairTotal:pairs.size,categories:by,details};
 console.log(m.id,JSON.stringify({...scores[m.id],details:undefined}))
}
fs.writeFileSync('models/results-diagnostic.json',JSON.stringify(scores,null,2));
// Interleaved runtime measurement, actual shipped minimal payloads.
const whole=rows.map(x=>x.text).join(' '),inputs=Array.from({length:40},(_,i)=>{const a=(i*101)%(whole.length-500);return whole.slice(a,a+500)});
const perf=[];
for(const m of models){let predict=m.predict,rawBytes=m.id==='v2'?557384:m.id==='v3-gap'?894938:null,gzipBytes=m.id==='v2'?246383:m.id==='v3-gap'?457448:null;
 if(ids.includes(m.id)){const dir='payload/'+m.id,p=pack(m.id,dir);rawBytes=p.rawBytes;gzipBytes=p.gzipBytes;const pkg=await import(pathToFileURL(path.resolve(dir,'node-loader.mjs')));predict=pkg.tokenize;
  for(const t of inputs.slice(0,3))if(JSON.stringify(predict(t))!==JSON.stringify(m.predict(t)))throw Error('package mismatch')}
 perf.push({id:m.id,predict,rawBytes,gzipBytes,samples:[]})
}
for(let i=0;i<10;i++)for(const m of perf)m.predict(inputs[i]);global.gc?.();
for(let i=0;i<inputs.length;i++)for(let j=0;j<perf.length;j++){
 const m=perf[(i+j)%perf.length],t=performance.now(),p=m.predict(inputs[i]);m.samples.push(performance.now()-t);if(p.join('')!==inputs[i])throw Error('runtime lossless error')
}
const result={};
for(const m of perf){m.samples.sort((a,b)=>a-b);result[m.id]={rawBytes:m.rawBytes,gzipBytes:m.gzipBytes,p50Ms:m.samples[19],p95Ms:m.samples[37],iterations:40};console.log('runtime',m.id,result[m.id])}
fs.writeFileSync('models/results-perf.json',JSON.stringify({method:'40 interleaved inputs of 500 UTF16 characters/model after 10 warmups. Actual minimal neural payload; shared Linux cloud CPU, not Apple hardware.',models:result},null,2))
