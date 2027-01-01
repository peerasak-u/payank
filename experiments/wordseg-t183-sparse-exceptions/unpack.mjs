export function unpackWeights(src){
 const d=new DataView(src.buffer,src.byteOffset,src.byteLength), n=d.getUint32(12,true), end=d.getUint32(16,true), count=d.getUint32(20,true);
 if(n!==(1<<18)||end<36||end>src.length||count>n)throw Error('size');
 const base=new Int8Array(src.buffer,src.byteOffset,4),lev=new Int8Array(src.buffer,src.byteOffset+4,8),freq=new Uint16Array(4),cum=new Uint16Array(4),table=new Uint8Array(4096);
 let total=0;for(let i=0;i<4;i++){const f=d.getUint16(24+2*i,true);if(!f||total+f>4096)throw Error('freq');freq[i]=f;cum[i]=total;table.fill(i,total,total+f);total+=f}if(total!==4096)throw Error('freq sum');
 let x=d.getUint32(32,true),p=36;const out=new Int8Array(n);
 for(let i=0;i<n;i++){const m=x&4095,s=table[m];out[i]=base[s];x=freq[s]*(x>>>12)+m-cum[s];while(x<(1<<23)){if(p>=end)throw Error('truncated');x=x*256+src[p++]}}
 if(p!==end||x!==(1<<23))throw Error('rans end');
 let k=-1;for(let i=0;i<count;i++){let v=0,shift=0,b;do{if(p>=src.length||shift>21)throw Error('exception truncation');b=src[p++];v+=(b&127)*2**shift;shift+=7}while(b&128);const gap=v>>>3;if(!gap||(k+=gap)>=n)throw Error('exception index');out[k]=lev[v&7]}
 if(p!==src.length)throw Error('trailing');return out;
}
