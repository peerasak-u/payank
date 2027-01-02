export function unpackExact(e){
 const t=new DataView(e.buffer,e.byteOffset,e.byteLength),count=t.getUint32(0,true),K=t.getUint16(4,true);
 if(count!==(1<<20)||K<1||K>36||e.length<10+4*K)throw Error('header');
 const lv=[],freq=[],cum=[],lut=new Uint8Array(4096);let total=0;
 for(let i=0;i<K;i++){lv.push(t.getInt16(6+2*i,true));let f=t.getUint16(6+2*K+2*i,true);if(!f||total+f>4096)throw Error('freq');freq.push(f);cum.push(total);lut.fill(i,total,total+f);total+=f;}
 if(total!==4096)throw Error('freq total');
 const out=new Int16Array(count);let state=t.getUint32(6+4*K,true),off=10+4*K;
 for(let i=0;i<count;i++){let slot=state&4095,j=lut[slot];out[i]=lv[j];state=freq[j]*(state>>>12)+slot-cum[j];while(state<(1<<23)){if(off>=e.length)throw Error('truncated');state=256*state+e[off++];}}
 if(state!==(1<<23)||off!==e.length)throw Error('end');return out;
}
