import fs from'node:fs';import{performance}from'node:perf_hooks';
const texts=fs.readFileSync('../t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).slice(0,100).map(r=>r.text);
for(const name of process.argv.slice(2)){
 const p=name==='T25'?'../arena-t25-nodict-contrast/package/node-loader.mjs':name.endsWith('-fast')?'./package-'+name.replace('-fast','')+'/runtime-fast.mjs':'./package-'+name+'/node-loader.mjs';
 const {tokenize}=await import(p);let count=0;const run=()=>{for(const s of texts)count+=tokenize(s).length};run();run();let ms=[];for(let i=0;i<7;i++){let t=performance.now();run();ms.push(performance.now()-t)}
 console.log(JSON.stringify({name,sentences:texts.length,chars:texts.reduce((a,s)=>a+s.length,0),ms,median:ms.sort((a,b)=>a-b)[3],count}));
}
