import fs from 'node:fs';import {syllableFeatures,windows,runs,legal} from './syllable-features.mjs';
import {other,post} from './rules.mjs';
const MASK=(1<<20)-1;
const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
function h(v,ns,p=0){let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&MASK}
export function createModel(model,weights){
const w=new Int8Array(weights.buffer,weights.byteOffset,weights.length);if(w.length!==MASK+1)throw Error('model size');
function boundary(text,features=syllableFeatures(text)){
 const {sy,x,local}=features,out=new Float32Array(text.length).fill(-Infinity),n=sy.length;
 const L=new Uint32Array(5),R=new Uint32Array(5);
 for(const win of windows(n))for(let i=win.lo;i<win.hi;i++){
   const r=sy[i],k=i*6,prev=i>win.start?x[k-6]:0,next=i+1<win.end?x[k+6]:0;
   for(let p=0;p<r.end-r.start;p++){const t=r.start+p;if(!t||!legal(text,t))continue;
    const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5];
    let z=w[h(p,0)];for(let j=0;j<6;j++)z+=w[h(x[k+j],j+1,p)];
    z+=w[h(a,7)]+w[h(b,8)]+w[h(b,9,p)]+w[h(a+(shape<<13),10)]+w[h(b+(shape<<14),11)]+w[h(b+(u<<14),12)]+w[h(a+(u<<13),13)]+w[h(prev,14,p)]+w[h(next,15,p)]+w[h(a+(l<<13),16)]+w[h(a+(rr<<13),17)]+w[h(b+(l<<14),18)]+w[h(b+(rr<<14),19)]+w[h(b+(bl<<14),20)];
    let lv=0,rv=0;
    
    for(let j=1;j<=5;j++){
      lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;
      rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;
      L[j-1]=lv;R[j-1]=rv;z+=w[h(lv,21+(j-1)*2)]+w[h(rv,22+(j-1)*2)];
    }
    for(let q=0;q<pairs.length;q++)z+=w[h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q)];
    out[t]=z*model.scale+model.bias;
   }
 }
 return out
}
function tokenize(text,threshold=model.threshold){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...other(r.text,{name:'mixed'}));continue}const z=boundary(r.text);let a=0;for(let i=1;i<z.length;i++)if(z[i]>threshold){out.push(r.text.slice(a,i));a=i}out.push(r.text.slice(a));}return post(out,{name:'mixed',abbr:true})}

return {boundary,tokenize}
}
let final=null;export function tokenize(text){if(!final){const model=JSON.parse(fs.readFileSync(new URL('result.json',import.meta.url),'utf8'));const weights=fs.readFileSync(new URL('weights.bin',import.meta.url));final=createModel(model,weights)}return final.tokenize(text)}
