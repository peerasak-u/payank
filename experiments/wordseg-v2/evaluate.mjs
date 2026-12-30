import fs from 'node:fs';import {gzipSync} from 'node:zlib';import {load,ids,manifest,verify} from './model.mjs';import {pack} from './pack.mjs';
verify();
const rows=fs.readFileSync('data/sealed.jsonl','utf8').trim().split('\n').map(JSON.parse);
function bounds(ts){const b=new Set([0]);let i=0;for(const t of ts){i+=t.length;b.add(i)}return b}
function targetBounds(x){const b=new Set([x.start]);let i=x.start;for(const t of x.target.split('|')){i+=t.length;b.add(i)}return b}
const corpus=['train-v1','train-new','wiki'].map(n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l).text).join('\n')).join('\n');
const key=r=>r.target.replaceAll('|','');
const unseen=rows.map(r=>!corpus.includes(key(r)));
const results={};
for(const id of ids){
 const m=load(id),by={},pairs=new Map;let ok=0,unseenOk=0,unseenN=0,oracle=0,merge=0,split=0;let detail=[];
 for(let i=0;i<rows.length;i++){const r=rows[i],pred=m.predict(r.text),b=bounds(pred),gold=targetBounds(r);if(pred.join('')!==r.text)throw Error('not lossless');
  const extra=[...b].filter(i=>i>r.start&&i<r.end&&!gold.has(i)),missing=[...gold].filter(i=>!b.has(i));
  const good=!extra.length&&!missing.length;ok+=good;merge+=missing.length>0;split+=extra.length>0;
  if(unseen[i]){unseenN++;unseenOk+=good}
  const cat=by[r.category]??={n:0,correct:0,falseMerge:0,falseSplit:0,unseenN:0,unseenCorrect:0};cat.n++;cat.correct+=good;cat.falseMerge+=missing.length>0;cat.falseSplit+=extra.length>0;if(unseen[i]){cat.unseenN++;cat.unseenCorrect+=good}
  if(r.pair){const a=pairs.get(r.pair)||[];a.push(good);pairs.set(r.pair,a)}
  if(['span','structured'].includes(id)){const map=m.oracle(r.text);if([...gold].every(x=>map.edges.has(x))&&r.target.split('|').every(t=>t.length<=24))oracle++}
  detail.push({category:r.category,text:r.text,target:r.target,pred,ok:good,unseen:unseen[i]});
 }
 results[id]={n:rows.length,correct:ok,unseenN,unseenCorrect:unseenOk,contrastPairs:[...pairs.values()].filter(a=>a.length===2&&a.every(Boolean)).length,contrastTotal:pairs.size,falseMerge:merge,falseSplit:split,categories:by,...['span','structured'].includes(id)?{targetOracle:oracle}:{},detail};
 console.log(id,JSON.stringify({...results[id],detail:undefined}))
}
fs.writeFileSync('models/results-diagnostic.json',JSON.stringify(results,null,2));
// Measured raw/gzip complete *inference* payload, no dataset, runtime dependency,
// Node executable or development artifacts; v1 uses its original published size.
const files=['runtime.mjs','v1-runtime.mjs',...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n)];
const result={};let corpusRuns=rows.map(r=>r.text).join(' ');let texts=[];for(let i=0;i<30;i++){const offset=(i*73)%(corpusRuns.length-500);texts.push(corpusRuns.slice(offset,offset+500))}
for(const id of ids){
 const m=load(id);for(let i=0;i<10;i++)m.predict(texts[i]);
 const samples=[];for(let i=0;i<60;i++){const t=performance.now();const x=texts[i%texts.length];const p=m.predict(x);if(p.join('')!==x)throw Error('not lossless');samples.push(performance.now()-t)}
 samples.sort((a,b)=>a-b);
 let raw=null,gzip=null;if(id==='v1'){raw=57089;gzip=31217}else if(id!=='intl'){
  const payload=pack(id,'payload/'+id);raw=payload.rawBytes;gzip=payload.gzipBytes;
 }
 result[id]={rawBytes:raw,gzipBytes:gzip,p50Ms:samples[30],p95Ms:samples[56],sampleChars:500,iterations:samples.length};
 console.log('runtime',id,result[id])
}
fs.writeFileSync('models/results-runtime.json',JSON.stringify(result,null,2))
