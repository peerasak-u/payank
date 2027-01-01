import fs from 'node:fs';import crypto from 'node:crypto';import os from 'node:os';import {performance} from 'node:perf_hooks';
const r=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n'),ix=Array.from({length:r.length},(_,i)=>[i,crypto.createHash('sha256').update('T280-speed:'+i).digest('hex')]).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,100).map(x=>x[0]),texts=ix.map(i=>JSON.parse(r[i]).text);
const result={scope:'100 own training raw rows selected index-only, paired warm serial CPU, base=T280, weighted=T292; not external benchmark',sampleRows:100,sampleChars:texts.reduce((s,t)=>s+t.length,0),indexHash:crypto.createHash('sha256').update(JSON.stringify(ix)).digest('hex'),cpu:os.cpus()[0].model,affinity:fs.readFileSync('/proc/self/status','utf8').match(/Cpus_allowed_list:\s*(.*)/)[1],warmups:4,rounds:9,seeds:{}};
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)],p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
let sink=0;
for(const seed of [6101,7103]){const models={};models.base=await import('../T280-weighted-full/packages/weighted-s'+seed+'-ep4/runtime.mjs');models.weighted=await import('./packages/full-s'+seed+'-ep4/runtime.mjs');
 const times={base:[],weighted:[]};for(let i=-4;i<9;i++){for(const arm of i%2===0?['base','weighted']:['weighted','base']){const start=performance.now();for(const t of texts)sink+=models[arm].tokenize(t).length;const took=performance.now()-start;if(i>=0)times[arm].push(took)}}
 const delta=times.weighted.map((x,i)=>x-times.base[i]);result.seeds[seed]={baseMedianMs:med(times.base),weightedMedianMs:med(times.weighted),baseP95Ms:p95(times.base),weightedP95Ms:p95(times.weighted),pairedMedianDeltaMs:med(delta),pairedDeltaMs:delta,...times};
}
if(!sink)throw Error('sink');fs.writeFileSync('speed-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
