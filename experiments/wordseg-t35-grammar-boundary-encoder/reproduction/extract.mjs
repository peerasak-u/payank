import fs from'node:fs';import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';import{features,EXTRACT_N}from'./features.mjs';import{createSpanScorer}from'./span-grammar.mjs';
const[outdir]=process.argv.slice(2),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const P=JSON.parse(fs.readFileSync('partition-private.json')),rows=read('../quality-t23-refine/train.jsonl'),E=read('../t18-repair-data/dev.jsonl'),cache=new Map,score=createSpanScorer(cache);
function emit(name,ids,corpus){
 const fd=fs.openSync(outdir+'/'+name+'.u32','w'),buf=new Uint32Array(4096*(EXTRACT_N+4));let u=0,n=0,j=0;
 for(const idx of ids){
  const r=corpus[idx];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');const cuts=new Set;let end=0;for(const w of r.tokens){end+=w.length;cuts.add(end)}
  for(const run of runs(r.text)){if(!run.thai||run.text.length<2)continue;for(const {t,f,junction}of features(run.text,'both',score)){const p=run.start+t;buf[u++]=idx;buf[u++]=p;buf[u++]=+cuts.has(p);buf[u++]=+junction;buf.set(f,u);u+=EXTRACT_N;n++;j+=junction;if(u===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));u=0}}}
  if(cache.size>200000)cache.clear();
 }
 if(u)fs.writeSync(fd,Buffer.from(buf.buffer,0,u*4));fs.closeSync(fd);console.log(name,n,'junction',j,'cache',cache.size);
}
emit('train',P.train,rows);cache.clear();
for(const k of ['fit','held']){emit(k,P[k],E);cache.clear()}
for(const k of ['familyFit','familyHeld']){emit(k,P[k],rows);cache.clear()}
