export function blockReader(bytes,bits,n,shift){const K=1<<bits,cb=(n>>>shift)*K;if(bytes.length!==cb+Math.ceil(n*bits/8)+1)throw Error('block shape');const c=new Int8Array(bytes.buffer,bytes.byteOffset,cb),a=new Uint8Array(bytes.buffer,bytes.byteOffset+cb,bytes.length-cb);
if(bits===2)return i=>c[((i>>>shift)<<2)+((a[i>>>2]>>>((i&3)<<1))&3)];
return i=>{const b=i*bits,j=b>>>3;return c[((i>>>shift)<<bits)+(((a[j]|(a[j+1]<<8))>>>(b&7))&(K-1))]}}
