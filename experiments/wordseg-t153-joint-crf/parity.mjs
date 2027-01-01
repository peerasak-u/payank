import fs from 'node:fs';
import readline from 'node:readline';
import {context,decode,SIZE} from '../payank-t149-context-crf/crf.mjs';
import{runs,syllableFeatures}from'../payank-t135-corrected-qat-distill/trimmed/distill-ep2/base/syllable-features.mjs';
const P=new URL('./',import.meta.url),read=f=>fs.readFileSync(new URL(f,P));
const matrix=read('../payank-t122-active-distill/trusted-features-private.u32');
const mods=[];for(const id of ['bce-6101','bce-2718','crf-6101','crf-2718']){
 const d=new URL('packages/'+id+'/',P),rd=f=>fs.readFileSync(new URL(f,d));
 const {unpackWeights}=await import(new URL('unpack.mjs',d)),w=unpackWeights(rd('weights.rans'));
 if(!Buffer.from(w).equals(read(id+'.bin')))throw Error('rANS mismatch');
 const cfg=JSON.parse(rd('result.json')),{createModel}=await import(new URL('base/runtime.mjs',d)),m=createModel(cfg,w),crf=new Int8Array(rd('crf.bin'));
 mods.push({id,cfg,m,w,crf,checked:0,exact:0,zeroChecked:0})
}
let idx=0,rows=0;
for await(const line of readline.createInterface({input:fs.createReadStream(new URL('../payank-t121-active-growth/clean-train-private.jsonl',P)),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('nontrain');rows++;
 const mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const q of runs(r.text)){if(!q.thai)continue;const f=syllableFeatures(q.text),zs=mods.map(m=>m.m.boundary(q.text,f));
 const {p}=context(zs[0],mods[0].cfg.threshold,f.sy);
 for(let j=0;j<mods.length;j++){const m=mods[j],z=zs[j],d=decode(z,m.cfg.threshold,f.sy,new Int8Array(SIZE));if(JSON.stringify(d)!==JSON.stringify(p.filter(i=>z[i]>m.cfg.threshold)))throw Error('zero residual');m.zeroChecked+=p.length}
 for(const i of p){if(mask.has(q.start+i))continue;const off=idx*43*4;for(let j=0;j<mods.length;j++){let m=mods[j],sum=0;for(let k=0;k<31;k++){let fidx=matrix.readUInt32LE(off+8+k*4)&((1<<18)-1);sum+=(new Int8Array(m.w.buffer,m.w.byteOffset,4))[(m.w[4+(fidx>>>2)]>>>((fidx&3)*2))&3]}
 let expected=Math.fround(sum*m.cfg.scale+m.cfg.bias);if(expected!==zs[j][i])throw Error('score mismatch '+m.id);m.checked++;m.exact++}idx++}
 }
}
if(idx!==324916)throw Error('matrix length');
const out={rows,idx,models:Object.fromEntries(mods.map(m=>[m.id,{rANSExact:true,checked:m.checked,exact:m.exact,zeroChecked:m.zeroChecked}]))};
fs.writeFileSync(new URL('parity-aggregate.json',P),JSON.stringify(out,null,2));console.log(out)
