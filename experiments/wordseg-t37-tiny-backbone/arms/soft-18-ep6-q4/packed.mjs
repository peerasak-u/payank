export function reader(bytes,bits,n){if(bits===8){if(bytes.length!==n)throw Error('size');const a=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length);return i=>a[i]}
const size=1<<bits;if(bytes.length!==size+Math.ceil(n*bits/8)+1)throw Error('packed size');const c=new Int8Array(bytes.buffer,bytes.byteOffset,size),a=new Uint8Array(bytes.buffer,bytes.byteOffset+size,bytes.length-size);
if(bits===4)return i=>c[(a[i>>>1]>>>((i&1)<<2))&15];if(bits===2)return i=>c[(a[i>>>2]>>>((i&3)<<1))&3];
return i=>{const bit=i*bits,j=bit>>>3;return c[((a[j]|(a[j+1]<<8))>>>(bit&7))&(size-1)]}}
