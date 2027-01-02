import fs from 'node:fs';import crypto from 'node:crypto';import os from 'node:os';import {performance} from 'node:perf_hooks';
const P='../../payank-recover/experiments/wordseg-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/';
const H=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if(H(P+'weights.rans')!=='04f7d7007c3094eb9890b5dfe95f3399067dfa17c8e9fe6390721ea1e5230714'||H(P+'result.json')!=='bf453841583e264c93eba3c408cffb6973e7f75dc36191e5af8a3dab77cfc6ff'||H(P+'abbr-model.bin')!=='7acd853b3be7489a7e2fd0da603172f3d5a86c845bee96de6f7fcc1a08293f1b')throw Error('T131 identity');
const T131=await import(P+'node-loader.mjs'),candidate=await import('./package/node-loader.mjs');
const lines=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n'),ix=Array.from({length:lines.length},(_,i)=>[i,crypto.createHash('sha256').update('T280-speed:'+i).digest('hex')]).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,100).map(x=>x[0]),texts=ix.map(i=>JSON.parse(lines[i]).text);
const models={T131,T345:candidate},ms={T131:[],T345:[]};let sink=0;
function med(a){let s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]}
function p95(a){let s=a.slice().sort((x,y)=>x-y);return s[Math.ceil(s.length*.95)-1]}
for(let i=-4;i<15;i++){
 for(const k of i%2===0?['T131','T345']:['T345','T131']){
  const t=performance.now();for(const text of texts){const toks=models[k].tokenize(text);if(toks.join('')!==text)throw Error('roundtrip');sink+=toks.length;}
  let elapsed=performance.now()-t;if(i>=0)ms[k].push(elapsed);
 }
}
if(!sink)throw Error('sink');
const out={scope:'Warm paired CPU100 on deterministic original own train raw v13 sample (T280 index-only selection, no gold or official/independent holdout data). Exact historic T131 weight/config/abbr identity verified. Model load excluded, text roundtrip assertion included.',sampleRows:100,utf16Units:texts.reduce((n,t)=>n+t.length,0),cpu:os.cpus()[0].model,affinity:fs.readFileSync('/proc/self/status','utf8').match(/Cpus_allowed_list:\s*(.*)/)[1],warmups:4,rounds:15,T131MedianMs:med(ms.T131),T345MedianMs:med(ms.T345),T131P95Ms:p95(ms.T131),T345P95Ms:p95(ms.T345),pairedMedianRatio:med(ms.T345.map((v,i)=>v/ms.T131[i])),allMs:ms};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
