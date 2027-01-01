// Four-symbol prefix stream: 0, 10, 110, 111. Restore exact original packed weight bytes.
export function unpackWeights(src){
 const n=new DataView(src.buffer,src.byteOffset,src.byteLength).getUint32(4,true);
 if(!n||n%4||src.length<13)throw Error('packed weights');
 const dst=new Uint8Array(5+(n>>>2));dst.set(src.subarray(0,4));dst[dst.length-1]=src[12];
 let pos=104;
 function bit(){if(pos>=src.length*8)throw Error('truncated prefix');return(src[pos>>>3]>>>(7-(pos++&7)))&1}
 for(let i=0;i<n;i++){
  let index=bit()?bit()?bit()?3:2:1:0;
  dst[(i>>>2)+4]|=src[8+index]<<((i&3)*2);
 }
 return dst;
}
