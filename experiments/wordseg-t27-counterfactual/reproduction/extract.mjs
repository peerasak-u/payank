import fs from 'node:fs';
import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import{features,N}from'./features.mjs';
const [outdir]=process.argv.slice(2),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const P=JSON.parse(fs.readFileSync('partition-private.json')),rows=read('../t23-refine-data/train.jsonl'),external=read('../t18-repair-data/dev.jsonl');
const exportSplit=(name,ids,rows)=>{
 const fd=fs.openSync(outdir+'/'+name+'.u32','w'),block=4096,buf=new Uint32Array(block*(N+3));let n=0,used=0;
 for(const idx of ids){
   const r=rows[idx];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');
   const cuts=new Set();let end=0;for(const w of r.tokens){end+=w.length;cuts.add(end)}
   for(const run of runs(r.text)){
     if(!run.thai||run.text.length<2)continue;
     for(const {t,f}of features(run.text)){
       const pos=run.start+t;buf[used++]=(r.row??idx);buf[used++]=pos;buf[used++]=+cuts.has(pos);buf.set(f,used);used+=N;n++;
       if(used===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));used=0}
     }
   }
 }
 if(used)fs.writeSync(fd,Buffer.from(buf.buffer,0,used*4));fs.closeSync(fd);console.log(name,n);
}
for(const k of ['train','fit','held'])exportSplit(k,P[k],rows);
exportSplit('external',external.map((_,i)=>i),external);

for(const k of ['replay','pseudo']){const a=read(outdir+'/'+k+'.jsonl');exportSplit(k,a.map((_,i)=>i),a)}
