import fs from 'node:fs';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
const n=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),ix=Array.from({length:n.length},(_,i)=>[i,crypto.createHash('sha256').update('payank-common-speed:' +i).digest('hex')]).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,100).map(x=>x[0]),texts=ix.map(i=>JSON.parse(n[i]).text);
const {tokenize:newModel}=await import('./packages/b20-6101-ep4/runtime.mjs');
const {tokenize:base}=await import('../../payank-recover/experiments/wordseg-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/node-loader.mjs');
const times={base:[],newModel:[]},models={base,newModel};let sink=0;
for(let i=-4;i<15;i++)for(const arm of i%2===0?['base','newModel']:['newModel','base']){const start=performance.now();for(const t of texts){const x=models[arm](t);if(x.join('')!==t)throw Error('roundtrip');sink+=x.length;}if(i>=0)times[arm].push(performance.now()-start)}
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
const out={scope:'warm paired CPU100 own raw, no official',rows:100,chars:texts.reduce((s,x)=>s+x.length,0),medianBaseMs:med(times.base),medianNewMs:med(times.newModel),pairedRatio:med(times.newModel.map((x,i)=>x/times.base[i])),times};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out.medianBaseMs,out.medianNewMs,out.pairedRatio)
