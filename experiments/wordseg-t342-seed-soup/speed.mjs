import fs from 'node:fs';import {performance} from 'node:perf_hooks';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),texts=rows.filter((_,i)=>fold[i]===0).slice(0,100).map(r=>r.text);
const d341='../'+fs.readdirSync('..').find(s=>s.startsWith('T341-'))+'/',arms=['seed6101','seed7103','exact','rounded'],models=[];
const {createModel}=await import('../T274-width-oof/runtime-20/runtime.mjs');
for(const seed of [6101,7103]){
 const stem=d341+'new-f0-s'+seed+'-ep4',b=fs.readFileSync(stem+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),cfg=JSON.parse(fs.readFileSync(stem+'.json'));cfg.threshold=-.3;models.push(createModel(cfg,Int8Array.from(b.subarray(8),i=>lev[i])));
}
for(const mode of ['exact','rounded']){
 const {createModel}=await import('./runtime-'+mode+'/runtime.mjs'),stem=mode+'-new-f0',b=fs.readFileSync(stem+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(stem+'-config.json')),w=mode==='exact'?new Int16Array(b.buffer,b.byteOffset,b.length/2):new Int8Array(b.buffer,b.byteOffset,b.length);models.push(createModel(cfg,w));
}
function med(a){let t=a.slice().sort((x,y)=>x-y);return t[Math.floor(t.length/2)]}
function one(j){let t=performance.now();for(const s of texts)if(models[j].tokenize(s).join('')!==s)throw Error('roundtrip');return performance.now()-t;}
for(let i=0;i<5;i++)for(let j=0;j<arms.length;j++)one(j);
const ms=arms.map(()=>[]);for(let i=0;i<15;i++)for(let j=0;j<arms.length;j++){let k=(i+j)%arms.length;ms[k].push(one(k))}
const result={scope:'Warm actual Node tokenizer, 100 fixed own-source held outer0 raw rows, 5 warmups/15 alternating rotations, no model load or official data, roundtrip check included.',rows:texts.length,medianMS:Object.fromEntries(arms.map((a,j)=>[a,med(ms[j])])),allMs:ms};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result.medianMS);
