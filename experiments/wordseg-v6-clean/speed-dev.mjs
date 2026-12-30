import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {performance} from 'node:perf_hooks';
const rows=fs.readFileSync('work/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const texts=[];for(let k=0;k<30;k++){let s='',i=k*101;while(s.length<500){s+=rows[i%rows.length].text+' ';i+=7}let t=s.slice(0,500);if(/[\ud800-\udbff]$/.test(t))t=t.slice(0,-1)+' ';texts.push(t)}
const out={workload:'30 fixed independent dev-derived inputs, exactly 500 UTF-16 code units; five warmup calls; single JS thread, cloud host with other training active; indicative not phone benchmark',node:process.version,variants:{}};
for(const w of ['work','work-widehash','work-bigspan','work-maskweak','work-hier','work-spanloss']){
 const f=JSON.parse(fs.readFileSync(w+'/models/frozen.json')),m=await import(pathToFileURL(path.resolve(w,'payload',f.selection.id,'node-loader.mjs')));
 for(const s of texts.slice(0,5))m.tokenize(s);
 const times=[];for(const s of texts){const t=performance.now(),p=m.tokenize(s);times.push(performance.now()-t);if(p.join('')!==s)throw Error('lossless failed '+w)}
 times.sort((a,b)=>a-b);out.variants[w]={rawBytes:f.size.rawBytes,devF1:f.selection.f1,p50ms:(times[14]+times[15])/2,p95ms:times[Math.ceil(.95*times.length)-1],minMs:times[0],maxMs:times.at(-1)};console.log(w,out.variants[w]);
}
fs.writeFileSync('runtime-speed-dev.json',JSON.stringify(out,null,2));
