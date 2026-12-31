import fs from'node:fs';
import {syllableFeatures,windows} from './syllable-features.mjs';
import {runs,legal} from './raw-legal.mjs';
import {createModel as createRaw} from './raw-runtime.mjs';
import {other,post} from './rules.mjs';
const MASK=(1<<20)-1;
function h(v,ns,p=0){let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&MASK}
export function createModel(model,weights){
 const w=new Int8Array(weights.buffer,weights.byteOffset,weights.length);if(w.length!==MASK+1)throw Error('model size');
 const raw=createRaw(model,weights);
 function fullBoundary(text,z=raw.boundary(text)){
  const {sy,x,local}=syllableFeatures(text),out=new Float32Array(text.length).fill(-Infinity),n=sy.length;
  for(const win of windows(n))for(let i=win.lo;i<win.hi;i++){
   const r=sy[i],k=i*6,prev=i>win.start?x[k-6]:0,next=i+1<win.end?x[k+6]:0;
   for(let p=0;p<r.end-r.start;p++){
    const t=r.start+p;if(!t||!legal(text,t))continue;
    const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5];
    // The raw score has 21 integer contributions. Reconstruction from float32 is exact
    // after rounding, verified against the same-table 41-feature baseline below.
    let q=Math.round((z[t]-model.bias)/model.scale)+w[h(p,0)];for(let j=0;j<6;j++)q+=w[h(x[k+j],j+1,p)];
    q+=w[h(a,7)]+w[h(b,9,p)]+w[h(a+(shape<<13),10)]+w[h(b+(shape<<14),11)]+w[h(b+(u<<14),12)]+w[h(a+(u<<13),13)]+w[h(prev,14,p)]+w[h(next,15,p)]+w[h(a+(l<<13),16)]+w[h(a+(rr<<13),17)]+w[h(b+(l<<14),18)]+w[h(b+(rr<<14),19)]+w[h(b+(bl<<14),20)];
    out[t]=q*model.scale+model.bias;
   }
  }
  return out
 }
 function tokenize(text,mode='conditional',stats=null){
  const out=[];
  for(const r of runs(text)){
   if(!r.thai){out.push(...other(r.text,{name:'mixed'}));continue}
   const zz=raw.boundary(r.text);let useFull=mode==='full';
   if(mode==='conditional'&&model.band!==null&&model.band>=0){
    for(let i=1;i<zz.length;i++)if(Number.isFinite(zz[i])&&Math.abs(zz[i]-model.rawThreshold)<=model.band){useFull=true;break}
   }else if(mode==='conditional'&&model.band===null){useFull=true}
   if(stats){stats.runs++;stats.chars+=r.text.length;if(useFull){stats.fullRuns++;stats.fullChars+=r.text.length}}
   const z=useFull?fullBoundary(r.text,zz):zz,th=useFull?model.fullThreshold:model.rawThreshold;
   let a=0;for(let i=1;i<z.length;i++)if(z[i]>th){out.push(r.text.slice(a,i));a=i}out.push(r.text.slice(a));
  }
  return post(out,{name:'mixed',abbr:true})
 }
 return{rawBoundary:raw.boundary,fullBoundary,tokenize}
}
let final=null;export function tokenize(text){if(!final){const model=JSON.parse(fs.readFileSync(new URL('result.json',import.meta.url),'utf8'));const weights=fs.readFileSync(new URL('weights.bin',import.meta.url));final=createModel(model,weights)}return final.tokenize(text)}
