import fs from'node:fs';
import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p));
const rows=read('../t23-refine-data/train.jsonl'),external=read('../t18-repair-data/dev.jsonl'),P=json('partition-private.json'),sel=json('fit-selection.json');
const cache=process.argv[2],out=[];
for(const m of sel.arms){
 const dir='./package-'+m.arm+'/',mod=await import(dir+'runtime.mjs'),wb=fs.readFileSync(dir+'weights.bin'),w=new Int8Array(wb.buffer,wb.byteOffset,wb.length),model=mod.createModel(m,wb),groups=[];
 for(const [s,rs]of [['fit',rows],['held',rows],['external',external]]){
  const b=fs.readFileSync(cache+'/'+s+'.u32'),d=new Uint32Array(b.buffer,b.byteOffset,b.byteLength/4),N=84;let row=-1,z,compared=0,exact=0,decisionExact=0,maxDifference=0;
  for(let k=0;k<d.length;k+=N){
   const i=d[k],t=d[k+1];
   if(i!==row){row=i;z=new Float32Array(rs[i].text.length).fill(-Infinity);for(const r of runs(rs[i].text))if(r.thai)z.set(model.boundary(r.text),r.start)}
   let zz=0;for(let j=0;j<m.features;j++)zz+=w[d[k+3+j]];
   // Python's quantized feature matrix is accumulated in int32 then cast to float32.
   const expected=Math.fround(Math.fround(zz*m.scale)+m.bias),got=z[t];
   exact+=+(expected===got);decisionExact+=+((expected>m.threshold)===(got>m.threshold));compared++;maxDifference=Math.max(maxDifference,Math.abs(expected-got));
  }
  if(decisionExact!==compared||maxDifference>1e-5)throw Error('parity failed '+m.arm+'/'+s+': '+maxDifference);
  groups.push({split:s,compared,bitExact:exact,decisionExact,maxDifference});
 }out.push({arm:m.arm,groups});
}
fs.writeFileSync('parity-aggregate.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));
