import fs from 'node:fs';
const {instance}=await WebAssembly.instantiate(fs.readFileSync(new URL('head.wasm',import.meta.url)));
const {memory,head}=instance.exports;
const f32=new Float32Array(memory.buffer),f64=new Float64Array(memory.buffer);
let next=131072; // reserve 512 KiB for per-call input and outputs
export function makeHead(weight,bias,dim,outdim){
 const wo=next,bo=wo+weight.length;next=bo+bias.length;for(let o=0;o<outdim;o++)for(let i=0;i<dim*2;i++)f32[wo+i*outdim+o]=weight[o*dim*2+i];f32.set(bias,bo);
 return (v,h,n)=>{const vh=n*dim,oo=vh*2;if(oo+n*outdim*2>131072)throw Error('head scratch cap');f32.set(v,0);f32.set(h,vh);head(0,vh*4,wo*4,bo*4,oo*4,n,dim,outdim);return f64.subarray(oo/2,oo/2+n*outdim)}
}
