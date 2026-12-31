import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
let start=performance.now();
const {tokenize}=await import('./v36/node-loader.mjs');
const init=performance.now()-start;
const rows=JSON.parse(fs.readFileSync('sentences.json','utf8'));
const chars=rows.reduce((a,b)=>a+[...b].length,0);
for(const s of rows.slice(0,10))tokenize(s);
const trials=[];
for(let rep=0;rep<3;rep++){
 const times=[],out=[];const t=performance.now();
 for(const s of rows){let q=performance.now();out.push(tokenize(s));times.push(performance.now()-q)}
 const ms=performance.now()-t;
 if(out.some((p,i)=>p.join('')!==rows[i]))throw Error('lossless failure');
 times.sort((a,b)=>a-b); trials.push({ms,charsPerSec:chars/(ms/1000),p50:times[49],p95:times[94]});
}
console.log(JSON.stringify({model:'Payank V36',mode:'loop (no native batch)',node:process.version,initMs:init,sentences:rows.length,chars,trials}));
