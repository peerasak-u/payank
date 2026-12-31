import fs from 'node:fs';
import {runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import{features,N}from'./features.mjs';
const[outdir]=process.argv.slice(2),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const P=JSON.parse(fs.readFileSync('../arena-t26-lexical-dropout/partition-private.json')),rows=read('../t23-refine-data/train.jsonl'),external=read('../t18-repair-data/dev.jsonl');
const data=Object.fromEntries(['synthetic-train','synthetic-fit','synthetic-held','replay-train'].map(k=>[k,read(k+'-private.jsonl')]));
const offsets={'synthetic-train':rows.length,'replay-train':rows.length,'synthetic-fit':rows.length+data['synthetic-train'].length,'synthetic-held':rows.length+data['synthetic-train'].length+data['synthetic-fit'].length};
function emit(name,ids,corpus,offset=0){
 const fd=fs.openSync(outdir+'/'+name+'.u32','w'),buf=new Uint32Array(4096*(N+3));let used=0,n=0;
 for(const idx of ids){
  const r=corpus[idx];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');
  const cuts=new Set();let end=0;for(const w of r.tokens){end+=w.length;cuts.add(end)}
  for(const run of runs(r.text)){
   if(!run.thai||run.text.length<2)continue;
   for(const{t,f}of features(run.text)){const p=run.start+t;buf[used++]=idx+offset;buf[used++]=p;buf[used++]=+cuts.has(p);buf.set(f,used);used+=N;n++;if(used===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));used=0}}
  }
 }
 if(used)fs.writeSync(fd,Buffer.from(buf.buffer,0,used*4));fs.closeSync(fd);console.log(name,n);
}
if(!process.argv.includes('--aug-only'))for(const k of ['train','fit','held'])emit(k,P[k],rows);
if(!process.argv.includes('--aug-only'))emit('external',external.map((_,i)=>i),external);
for(const k of Object.keys(data))emit(k,data[k].map((_,i)=>i),data[k],offsets[k]);
