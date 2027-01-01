// Prefix decoding with 8-bit windows. Build a tiny table once per load.
export function unpackWeights(src){
 const n=new DataView(src.buffer,src.byteOffset,src.byteLength).getUint32(4,true);
 if(!n||n%4||src.length<13)throw Error('packed weights');
 const dst=new Uint8Array(5+(n>>>2));dst.set(src.subarray(0,4));dst[dst.length-1]=src[12];
 const used=new Uint8Array(256),count=new Uint8Array(256),val=new Uint16Array(256);
 for(let k=0;k<256;k++){let p=0,l=0,z=0;while(p<8){let b=(k>>>(7-p))&1,idx=0,w=1;if(b){if(p+1>=8)break;w=2;idx=1;if((k>>>(6-p))&1){if(p+2>=8)break;w=3;idx=2+((k>>>(5-p))&1)}}z|=src[8+idx]<<(2*l);l++;p+=w}used[k]=p;count[k]=l;val[k]=z}
 let pos=104,done=0,acc=0,bits=0,j=4;
 while(done<n){
  if(pos>=src.length*8)throw Error('truncated prefix');
  const off=pos&7,i=pos>>>3,k=(((src[i]<<8)|(src[i+1]??0))>>>(8-off))&255;
  let c=Math.min(count[k],n-done);if(!c)throw Error('invalid prefix');
  acc|=(val[k]&((1<<(2*c))-1))<<bits;bits+=2*c;done+=c;pos+=used[k];
  while(bits>=8){dst[j++]=acc&255;acc>>>=8;bits-=8}
 }
 if(j!==dst.length-1||bits)throw Error('size');return dst;
}
