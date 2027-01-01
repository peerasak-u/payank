// Four-symbol static rANS, 12-bit normalized frequencies, byte renormalization.
export function unpackWeights(src){
 const d=new DataView(src.buffer,src.byteOffset,src.byteLength),n=d.getUint32(4,true);
 if(src.length<21||!n||n%4||n>1<<24)throw Error('packed weights');
 const freq=new Uint16Array(4),cum=new Uint16Array(4),table=new Uint8Array(4096);
 let total=0;
 for(let i=0;i<4;i++){const f=d.getUint16(8+2*i,true);if(!f||total+f>4096)throw Error('frequency');freq[i]=f;cum[i]=total;table.fill(i,total,total+f);total+=f}
 if(total!==4096)throw Error('frequency sum');
 let x=d.getUint32(17,true),p=21;
 const dst=new Uint8Array(5+(n>>>2));dst.set(src.subarray(0,4));dst[dst.length-1]=src[16];
 for(let i=0;i<n;i++){
  const m=x&4095,s=table[m];dst[(i>>>2)+4]|=s<<((i&3)*2);x=freq[s]*(x>>>12)+m-cum[s];
  while(x<(1<<23)){if(p>=src.length)throw Error('truncated rANS');x=x*256+src[p++]}
 }
 if(p!==src.length||x!==1<<23)throw Error('rANS end');
 return dst;
}
