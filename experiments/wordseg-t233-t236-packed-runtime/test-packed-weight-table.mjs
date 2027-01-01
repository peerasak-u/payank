import assert from 'node:assert/strict';
import {decodePackedRans8,makeWeightLookup} from './packed-weight-table.mjs';

const L=1<<23,SCALE=1<<12;
function syntheticRans(symbols) {
  // Deliberately artificial values and uniform frequencies, not learned weights.
  const codebook=[-9,-5,-2,-1,0,1,3,10];
  const freq=Array(8).fill(512),cum=freq.map((_,i)=>i*512);
  let state=L,renorm=[];
  for(let i=symbols.length-1;i>=0;i--){
    const s=symbols[i],f=freq[s],limit=((L>>>12)<<8)*f;
    while(state>=limit){renorm.push(state&255);state=Math.floor(state/256)}
    state=Math.floor(state/f)*SCALE+(state%f)+cum[s];
  }
  const out=new Uint8Array(32+renorm.length),v=new DataView(out.buffer);
  out.set(Int8Array.from(codebook),0);v.setUint32(8,symbols.length,true);
  for(let i=0;i<8;i++)v.setUint16(12+2*i,freq[i],true);
  v.setUint32(28,state,true);out.set(renorm.reverse(),32);
  return{out,codebook};
}
let tested=0;
for(const count of [1,2,3,7,8,9,15,16,17,127,128,129,1024,1025]){
  const symbols=Array.from({length:count},(_,i)=>(i*5+(i>>>2))&7);
  const {out,codebook}=syntheticRans(symbols);
  const dense=Int8Array.from(symbols,s=>codebook[s]);
  for(const mode of ['nibble','threebit']){
    const p=decodePackedRans8(out,{mode,expectedCount:count}),f=makeWeightLookup(p,count);
    assert.deepEqual([...p.levels],codebook);
    assert.equal(p.levels.byteLength,8);
    assert.equal(p.levels.buffer.byteLength,8);
    assert.notEqual(p.levels.buffer,out.buffer);
    assert.notEqual(p.packed.buffer,out.buffer);
    assert.equal(p.packed.byteLength,Math.ceil(count*(mode==='nibble'?4:3)/8));
    assert.equal(p.packed.buffer.byteLength,p.packed.byteLength);
    for(let i=0;i<count;i++){assert.equal(f(i),dense[i]);assert.equal(makeWeightLookup(dense,count)(i),dense[i]);tested++}
  }
  assert.throws(()=>decodePackedRans8(out,{expectedCount:count+1}));
  assert.throws(()=>decodePackedRans8(out,{mode:'unknown'}));
}
assert.throws(()=>decodePackedRans8(new Uint8Array(31)));
console.log('Synthetic packed lookup checks passed:',tested);
