// Exact standalone JS speed on fixed independent clean dev examples, no official data.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {performance} from 'node:perf_hooks';import os from 'node:os';
const dev=fs.readFileSync('wordseg-v8/work/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const lengths=[[1,40],[41,80],[81,160],[161,1000]];
const samples=lengths.map(([lo,hi])=>dev.filter(r=>r.text.length>=lo&&r.text.length<=hi).sort((a,b)=>a.text.length-b.text.length).filter((_,i,all)=>i%Math.max(1,Math.floor(all.length/50))===0).slice(0,50).map(r=>r.text));
const result={cpu:os.cpus()[0]?.model,visibleLogicalCPUs:os.cpus().length,node:process.version,method:'single-process actual tokenize(); fixed independent clean dev text lengths, warmup 20, 3 repetitions, no official data; host scheduling may affect p95',models:[]};
const quant=(a,q)=>a[Math.min(a.length-1,Math.floor(q*a.length))];
for(const dir of process.argv.slice(2)){
 const f=JSON.parse(fs.readFileSync(dir+'/models/frozen.json')),id=f.selection.id,m=await import(pathToFileURL(path.resolve(dir,'payload',id,'node-loader.mjs')));const first=samples.flat().slice(0,20);for(const s of first)m.tokenize(s);
 let groups=[];for(let i=0;i<samples.length;i++){const a=samples[i];if(!a.length)continue;let times=[],chars=0,ms=0;for(let k=0;k<3;k++)for(const s of a){const t=performance.now(),p=m.tokenize(s),d=performance.now()-t;if(p.join('')!==s)throw Error('lossless');times.push(d);chars+=s.length;ms+=d;}times.sort((a,b)=>a-b);groups.push({lengthRange:lengths[i],examples:a.length,medianChars:a.map(s=>s.length).sort((a,b)=>a-b)[Math.floor(a.length/2)],p50Ms:quant(times,.5),p95Ms:quant(times,.95),charsPerSecond:chars/(ms/1000)});}
 result.models.push({dir,id,rawBytes:f.size?.rawBytes,groups});console.log(id,groups.map(z=>[z.lengthRange,z.p50Ms.toFixed(2),z.p95Ms.toFixed(2)]));
}
fs.writeFileSync('overnight-speed.json',JSON.stringify(result,null,2));
