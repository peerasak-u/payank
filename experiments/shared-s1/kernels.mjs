import fs from 'node:fs';
const {instance}=await WebAssembly.instantiate(fs.readFileSync(new URL('kernels.wasm',import.meta.url)));
const {memory,convKC,convCK}=instance.exports;
const f32=new Float32Array(memory.buffer);
const cache=new WeakMap();let next=262144; // float offsets: first 1MB is scratch
function weights(weight,bias,ci,co,K,ck){
 let p=cache.get(weight);if(p)return p;
 const off=next;next+=weight.length+4;const bo=next;next+=bias.length+4;if(next>f32.length)throw Error('WASM memory cap');
 for(let k=0;k<K;k++)for(let c=0;c<ci;c++)for(let o=0;o<co;o++)f32[off+(k*ci+c)*co+o]=weight[ck?(o*ci+c)*K+k:(o*K+k)*ci+c];
 f32.set(bias,bo);p=[off*4,bo*4];cache.set(weight,p);return p;
}
export function convW(input,n,ci,co,K,weight,bias,out,outDim,shift,d=1,ck=false){
 if(co%16||input.length>131072||out.length>131072)throw Error('kernel shape');
 const [wp,bp]=weights(weight,bias,ci,co,K,ck);f32.set(input,0);f32.set(out,131072);
 (ck?convCK:convKC)(0,wp,bp,131072*4,n,ci,co,K,d,outDim,shift);
 out.set(f32.subarray(131072,131072+out.length));
}
