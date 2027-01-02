import fs from 'node:fs';
import crypto from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const eligible=JSON.parse(fs.readFileSync('../T446-capacity-ceiling/rows-private.json')),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n');
const rows=eligible.map(r=>({i:r.i,text:JSON.parse(raw[r.i]).text})),rank=x=>crypto.createHash('sha256').update('T449-speed:'+x.i).digest('hex'),sample=[...rows].sort((a,b)=>rank(a).localeCompare(rank(b))).slice(0,100).map(r=>r.text);
const pack=JSON.parse(fs.readFileSync('pack-aggregate.json')), models=[],receipt={scope:'exact own FIT raw; no scoring or labels','packages':0,'tokenChecks':0,'timing100':{},'sampleRows':sample.length,'exact':true};
for(const name of Object.keys(pack.arms)){
 const x=fs.readFileSync(name+'.bin'),lev=new Int8Array(x.buffer,x.byteOffset,8),w=Int8Array.from(x.subarray(8),i=>lev[i]),cfg=JSON.parse(fs.readFileSync('packages/'+name+'/result.json'));
 const direct=createModel(cfg,w),p=await import('./packages/'+name+'/runtime.mjs');receipt.packages++;models.push({name,p,ms:[]});
 for(const r of rows){const a=direct.tokenize(r.text),b=p.tokenize(r.text);if(a.join('')!==r.text||JSON.stringify(a)!==JSON.stringify(b))throw Error('parity');receipt.tokenChecks++}
}
function time(m){let t=performance.now();for(const s of sample){if(m.p.tokenize(s).join('')!==s)throw Error('sample parity')}return performance.now()-t}
for(let i=0;i<5;i++)for(const m of models)time(m);
for(let i=0;i<15;i++)for(let j=0;j<models.length;j++){const m=models[(i+j)%models.length];m.ms.push(time(m))}
for(const m of models)receipt.timing100[m.name]={medianMs:[...m.ms].sort((a,b)=>a-b)[7],runs:m.ms.length};
fs.writeFileSync('verify-aggregate.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});console.log(receipt);
