import fs from'node:fs';
import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import{features,N}from'./features.mjs';
const [outdir]=process.argv.slice(2),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),P=JSON.parse(fs.readFileSync('partition-private.json')),rows=read('../t23-refine-data/train.jsonl'),external=read('../t18-repair-data/dev.jsonl');
function emit(name,ids,corpus){
 const fd=fs.openSync(outdir+'/'+name+'.u32','w'),buf=new Uint32Array(4096*(N+3));let used=0,n=0;
 for(const idx of ids){
   const r=corpus[idx];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');const cuts=new Set;let end=0;for(const w of r.tokens){end+=w.length;cuts.add(end)}
   for(const run of runs(r.text)){if(!run.thai||run.text.length<2)continue;for(const {t,f}of features(run.text)){const p=run.start+t;buf[used++]=idx;buf[used++]=p;buf[used++]=+cuts.has(p);buf.set(f,used);used+=N;n++;if(used===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));used=0}}}
 }
 if(used)fs.writeSync(fd,Buffer.from(buf.buffer,0,used*4));fs.closeSync(fd);console.log(name,n)
}
emit('train',P.train,rows);for(const k of ['fit','held'])emit(k,P[k],external);
const pp=[];
for(let id=0;id<P.pairs.length;id++){
 const p=P.pairs[id],f=[],labels=[];
 for(const side of ['plus','minus']){
  const c=P.contexts[p[side]],pos=c.a+p.offset;let got=null;
  for(const run of runs(c.text)){if(!run.thai||run.start>=pos||run.end<=pos)continue;for(const v of features(run.text))if(run.start+v.t===pos){got=v.f;break}}
  f.push(got);labels.push(+c.cuts.includes(p.offset))
 }
 if(labels.join(',')!=='1,0')throw Error('opposite labels');
 if(f.some(x=>!x))continue;pp.push({id,plus:f[0],minus:f[1]})
}
fs.writeFileSync(outdir+'/pairs-private.json',JSON.stringify(pp));console.log('legal pairs',pp.length,'of',P.pairs.length)
