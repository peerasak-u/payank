export function sparseReader(bytes,bits,n,exceptions){const K=1<<bits,packedLength=Math.ceil(n*bits/8)+1,main=K+packedLength,pad=main&1,offStart=main+pad,blocks=n>>>8,entryStart=offStart+2*(blocks+1);if(bytes.length!==entryStart+2*exceptions)throw Error('sparse shape');
const c=new Int8Array(bytes.buffer,bytes.byteOffset,K),a=new Uint8Array(bytes.buffer,bytes.byteOffset+K,packedLength),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),o=new Uint16Array(blocks+1),e=new Uint16Array(exceptions);
for(let i=0;i<o.length;i++)o[i]=view.getUint16(offStart+2*i,true);for(let i=0;i<e.length;i++)e[i]=view.getUint16(entryStart+2*i,true);
function val(i){const bit=i*bits,j=bit>>>3;return c[((a[j]|(a[j+1]<<8))>>>(bit&7))&(K-1)]}
return i=>{const b=i>>>8,s=i&255;for(let j=o[b],end=o[b+1];j<end;j++){const u=e[j],k=u&255;if(k===s)return (u<<16)>>24;if(k>s)break}return val(i)}}
