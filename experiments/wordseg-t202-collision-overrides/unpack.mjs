import{unpackWeights as base}from './unpack-base.mjs';
export function unpackWeights(src){
 const d=new DataView(src.buffer,src.byteOffset,src.byteLength),len=d.getUint32(0,true),count=d.getUint32(4,true);
 if(src.length<8+len)throw Error('truncated base');const raw=base(src.subarray(8,8+len));if(raw.length!==1<<18)throw Error('base width');
 const out=new Int8Array(1<<20);for(let k=0;k<4;k++)out.set(raw,k*(1<<18));const levels=new Int8Array(src.buffer,src.byteOffset+8,8);
 let p=8+len,id=0;for(let k=0;k<count;k++){let x=0,s=0,b;do{if(p>=src.length||s>21)throw Error('override varint');b=src[p++];x|=(b&127)<<s;s+=7}while(b&128);
 const delta=x>>>3;if(k>0&&!delta)throw Error('not sorted');id+=delta;if(id>=out.length)throw Error('override ID');out[id]=levels[x&7];}
 if(p!==src.length)throw Error('override trailing');return out;
}
