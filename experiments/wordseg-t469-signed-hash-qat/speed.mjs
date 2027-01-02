import fs from'node:fs';import crypto from'node:crypto';import{performance}from'node:perf_hooks';
const ids=JSON.parse(fs.readFileSync('../T446-capacity-ceiling/rows-private.json')),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),sha=x=>crypto.createHash('sha256').update('T469-speed:'+x.i).digest('hex');
const sample=[...ids].sort((a,b)=>sha(a).localeCompare(sha(b))).slice(0,100).map(r=>JSON.parse(raw[r.i]).text),pack=JSON.parse(fs.readFileSync('pack-aggregate.json')),models=[];
for(const k of Object.keys(pack.arms))models.push({name:k,m:await import('./packages/'+k+'/runtime.mjs'),ms:[]});

function run(m){const t=performance.now();for(const s of sample)if(m.m.tokenize(s).join('')!==s)throw Error('roundtrip');return performance.now()-t}
for(const f of [0,1,2])for(const seed of [6101,7103]){const name="D-f"+f+"-s"+seed+"-ep16";models.push({name,m:await import("../T464-reverse-transfer-diagnostic/packages/"+name+"/runtime.mjs"),ms:[]})}
for(let i=0;i<5;i++)for(const m of models)run(m);
for(let i=0;i<15;i++)for(let j=0;j<models.length;j++){const m=models[(i+j)%models.length];m.ms.push(run(m))}
const out={scope:'own FIT raw-only warm CPU; not official/device',texts:sample.length,rotations:15,models:Object.fromEntries(models.map(m=>[m.name,[...m.ms].sort((a,b)=>a-b)[7]]))};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(out)
