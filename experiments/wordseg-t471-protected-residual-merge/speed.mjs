import fs from'node:fs';import{performance}from'node:perf_hooks';
const ids=JSON.parse(fs.readFileSync('../T446-capacity-ceiling/rows-private.json')),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),sample=ids.slice(0,100).map(r=>JSON.parse(raw[r.i]).text),pack=JSON.parse(fs.readFileSync('pack-aggregate.json')),models=[{name:'F0',m:await import('../T340-natural-distill-frozen/packages/b20-6101-ep4/runtime.mjs'),ms:[]}];
for(const name of Object.keys(pack.arms))models.push({name,m:await import('./packages/'+name+'/runtime.mjs'),ms:[]});
function run(m){let t=performance.now();for(const s of sample)if(m.m.tokenize(s).join('')!==s)throw Error('roundtrip');return performance.now()-t}
for(let i=0;i<5;i++)for(const m of models)run(m);
for(let i=0;i<15;i++)for(let j=0;j<models.length;j++){const m=models[(i+j)%models.length];m.ms.push(run(m))}
const ms=Object.fromEntries(models.map(m=>[m.name,[...m.ms].sort((a,b)=>a-b)[7]]));fs.writeFileSync('speed-aggregate.json',JSON.stringify({scope:'own FIT sample100',models:ms},null,2)+'\n',{flag:'wx'});console.log(ms)
