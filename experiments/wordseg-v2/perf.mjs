// Independent post-freeze performance harness. No model tuning; interleaved
// fixed inputs reduce order/JIT/host-load bias and exercise actual minimal payload.
import fs from 'node:fs';import os from 'node:os';import {pathToFileURL} from 'node:url';
import {load,ids,verify} from './model.mjs';import {pack} from './pack.mjs';
verify();
const rows=fs.readFileSync('data/sealed.jsonl','utf8').trim().split('\n').map(JSON.parse);
const whole=rows.map(x=>x.text).join(' ');
const inputs=Array.from({length:80},(_,i)=>{const offset=(i*137)%(whole.length-500);return whole.slice(offset,offset+500)});
const models=[];
for(const id of ids){const m=load(id);let predict=m.predict,rawBytes=null,gzipBytes=null;
 if(id==='v1'){rawBytes=57089;gzipBytes=31217}
 else if(id!=='intl'){
  const dir='payload/'+id,p=pack(id,dir);rawBytes=p.rawBytes;gzipBytes=p.gzipBytes;
  const pkg=await import(pathToFileURL(process.cwd()+'/'+dir+'/node-loader.mjs'));
  predict=pkg.tokenize;for(const x of inputs.slice(0,4))if(JSON.stringify(predict(x))!==JSON.stringify(m.predict(x)))throw Error('package mismatch '+id);
 }
 models.push({id,predict,rawBytes,gzipBytes,samples:[]});
}
for(let i=0;i<24;i++)for(const m of models)m.predict(inputs[i]);
global.gc?.();
for(let i=0;i<inputs.length;i++){
 const text=inputs[i];
 for(let j=0;j<models.length;j++){
  const m=models[(j+i)%models.length],start=performance.now(),tokens=m.predict(text);m.samples.push(performance.now()-start);
  if(tokens.join('')!==text)throw Error('not lossless '+m.id)
 }
}
const out={node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,reportedLogicalCPUs:os.cpus().length,method:'80 interleaved 500 UTF16-char inputs/model after 24/model warmups. No other experiment workers running. Actual minimal V2 payload. Wall-clock, shared cloud CPU, not Mac/iPhone.',models:{}};
for(const m of models){m.samples.sort((a,b)=>a-b);out.models[m.id]={rawBytes:m.rawBytes,gzipBytes:m.gzipBytes,p50Ms:m.samples[39],p95Ms:m.samples[75],iterations:m.samples.length};console.log(m.id,out.models[m.id])}
fs.writeFileSync('models/results-perf-interleaved.json',JSON.stringify(out,null,2));
