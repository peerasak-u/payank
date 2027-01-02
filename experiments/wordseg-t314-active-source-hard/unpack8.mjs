export function unpackWeights(src){
 const d=new DataView(src.buffer,src.byteOffset,src.byteLength),n=d.getUint32(8,true);
 if(src.length<32||![1<<18,1<<19,1<<20,1<<21,1<<22].includes(n))throw Error('packed8 size');
 const freq=new Uint16Array(8),cum=new Uint16Array(8),table=new Uint8Array(4096),levels=new Int8Array(src.buffer,src.byteOffset,8);
 let total=0;for(let i=0;i<8;i++){const f=d.getUint16(12+2*i,true);if(!f||total+f>4096)throw Error('freq');freq[i]=f;cum[i]=total;table.fill(i,total,total+f);total+=f}if(total!==4096)throw Error('freq sum');
 let x=d.getUint32(28,true),p=32;const out=new Int8Array(n);
 for(let i=0;i<n;i++){const m=x&4095,s=table[m];out[i]=levels[s];x=freq[s]*(x>>>12)+m-cum[s];while(x<(1<<23)){if(p>=src.length)throw Error('truncated');x=x*256+src[p++]}}
 if(p!==src.length||x!==(1<<23))throw Error('rans end');return out;
}
