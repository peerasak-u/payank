import fs from 'node:fs';import {runs,legal,hash} from './raw-legal.mjs';
import {other,post} from './rules.mjs';
const MASK=(1<<20)-1;
function h(v,ns,p=0){let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&MASK}
export function createModel(model,weights){
const w=new Int8Array(weights.buffer,weights.byteOffset,weights.length);if(w.length!==MASK+1)throw Error('model size');
function boundary(text){
 const out=new Float32Array(text.length).fill(-Infinity);
 for(let t=1;t<text.length;t++){
   if(!legal(text,t))continue;let z=w[h((hash("R"+text.slice(Math.max(0,t-1),Math.min(text.length,t+2)))&16383)+1,8)];
    let lv=0,rv=0;
    const L=[],R=[];
    for(let j=1;j<=5;j++){
      lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;
      rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;
      L.push(lv);R.push(rv);z+=w[h(lv,21+(j-1)*2)]+w[h(rv,22+(j-1)*2)];
    }
    const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
    for(let q=0;q<pairs.length;q++)z+=w[h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q)];
    out[t]=z*model.scale+model.bias;
 }
 return out
}
function tokenize(text,threshold=model.threshold){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...other(r.text,{name:'mixed'}));continue}const z=boundary(r.text);let a=0;for(let i=1;i<z.length;i++)if(z[i]>threshold){out.push(r.text.slice(a,i));a=i}out.push(r.text.slice(a));}return post(out,{name:'mixed',abbr:true})}

return {boundary,tokenize}
}
let final=null;export function tokenize(text){if(!final){const model=JSON.parse(fs.readFileSync(new URL('result.json',import.meta.url),'utf8'));const weights=fs.readFileSync(new URL('weights.bin',import.meta.url));final=createModel(model,weights)}return final.tokenize(text)}
