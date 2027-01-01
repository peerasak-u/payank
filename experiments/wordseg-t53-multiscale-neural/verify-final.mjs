import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),R=process.env.PAYANK_WORKDIR||process.cwd(),f=JSON.parse(fs.readFileSync(P+'/release-frozen.json')),fits=JSON.parse(fs.readFileSync(P+'/frozen-fit.json')),helds=JSON.parse(fs.readFileSync(P+'/held-aggregate.json'));
const all=fs.readFileSync(R+'/t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const spans=a=>{let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s};
for(const a of f.arms){const{tokenize}=await import(pathToFileURL(P+'/final/'+a.id+'/node-loader.mjs'));for(const mode of ['fit','held']){const rows=all.filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===(mode==='fit'?0:1)),counts={},sum=[0,0,0];
for(const r of rows){const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('lossless');const s=spans(p),g=spans(r.tokens),n=[...s].filter(x=>g.has(x)).length,c=counts[r.source]??=[0,0,0];for(let i=0;i<3;i++){const v=[n,s.size,g.size][i];c[i]+=v;sum[i]+=v}}
const macro=Object.values(counts).reduce((a,c)=>a+2*c[0]/(c[1]+c[2]),0)/Object.keys(counts).length,micro=2*sum[0]/(sum[1]+sum[2]),objective=(macro+micro)/2;
const target=(mode==='fit'?fits:helds).arms.find(x=>x.id===a.source)[a.id.split('-')[1]].objective;if(Math.abs(objective-target)>1e-12)throw Error('parity '+a.id+' '+mode+' '+objective+' vs '+target);console.log(a.id,mode,objective,'parity OK')}}
