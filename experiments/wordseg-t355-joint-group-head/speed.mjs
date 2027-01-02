import fs from 'node:fs';import {performance} from 'node:perf_hooks';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json','utf8'));
const texts=rows.filter((_,i)=>fold[i]===0).slice(0,100).map(r=>r.text);if(texts.length!==100)throw Error('sample');
const arms=['base','joint'],seeds=[6101,7103],out=[];
function median(arr){const x=arr.slice().sort((a,b)=>a-b);return x[Math.floor(x.length/2)]}
for(const seed of seeds){
 const models=[];
 for(const arm of arms){
  const {createModel}=await import(arm==='base'?'../T274-width-oof/runtime-20/runtime.mjs':'./runtime/runtime.mjs');
  const file=(arm==='base'?'../T341-combined-natural-nested/new':arm)+'-f0-s'+seed+'-ep4';const b=fs.readFileSync(file+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),cfg=JSON.parse(fs.readFileSync(file+'.json'));cfg.threshold=-.3;if(arm==='joint')cfg.head=JSON.parse(fs.readFileSync(file+'-head.json')).map(Math.fround);
  models.push(createModel(cfg,Int8Array.from(b.subarray(8),i=>lev[i])));
 }
 function one(j){const t=performance.now();for(const text of texts)if(models[j].tokenize(text).join('')!==text)throw Error('roundtrip');return performance.now()-t;}
 for(let i=0;i<5;i++)for(let j=0;j<2;j++)one(j);
 const ms=arms.map(()=>[]);
 for(let i=0;i<15;i++)for(let j=0;j<2;j++){const k=(j+i)%2;ms[k].push(one(k))}
 out.push({seed,medianMs:Object.fromEntries(arms.map((a,j)=>[a,median(ms[j])])),pairedRatio:Object.fromEntries(arms.slice(1).map((a,j)=>[a,median(ms[j+1].map((v,k)=>v/ms[0][k]))])),allMs:ms});
}
const result={scope:'Warm Node actual integrated runtime tokenize on 100 fixed own-training fold0 raw held rows; no official data, no weight load, timing includes roundtrip check. 5 warmups + 15 alternating rotations per seed.',rows:texts.length,utf16Units:texts.reduce((n,t)=>n+t.length,0),arms,out};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(out.map(({seed,medianMs,pairedRatio})=>({seed,medianMs,pairedRatio})));
