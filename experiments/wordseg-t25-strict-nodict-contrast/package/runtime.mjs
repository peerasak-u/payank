import fs from'node:fs';import{createModel}from'./base/runtime.mjs';import{runs,syllableFeatures}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';import{localFeatures,H,R}from'./features.mjs';
export function createExpertModel(cfg,ew,rw,baseCfg,bw){
 const E=new Int8Array(ew.buffer,ew.byteOffset,ew.length),G=new Int8Array(rw.buffer,rw.byteOffset,rw.length),base=createModel(baseCfg,bw);
 if(E.length!==4*H||G.length!==4*R)throw Error('size');
 function boundary(text){
  const feature=syllableFeatures(text),z=base.boundary(text,feature),delta=new Float32Array(z.length),d=[0,0,0,0],a=[0,0,0,0];for(const x of localFeatures(text,feature)){
   d.fill(0);a.fill(0);for(let k=0;k<4;k++){for(const f of x.f){d[k]+=E[k*H+f];a[k]+=G[k*R+(f&(R-1))]}d[k]*=cfg.expertScale;a[k]*=cfg.routerScale}
   const m=Math.max(...a);let den=0,num=0;for(let k=0;k<4;k++){const p=Math.exp(a[k]-m);den+=p;num+=p*d[k]}delta[x.t]=num/den
  }return{z,delta}
 }
 function tokenize(text){const out=[];for(const q of runs(text)){if(!q.thai){out.push(...other(q.text,{name:'mixed'}));continue}const {z,delta}=boundary(q.text),th=cfg.threshold;let a=0;for(let i=1;i<z.length;i++)if(z[i]+cfg.lambda*delta[i]>th){out.push(q.text.slice(a,i));a=i}out.push(q.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}
 return{boundary,tokenize}
}
let m=null;export function tokenize(s){if(!m){const r=f=>fs.readFileSync(new URL(f,import.meta.url));m=createExpertModel(JSON.parse(r('result.json')),r('experts.bin'),r('router.bin'),JSON.parse(r('base/result.json')),r('base/weights.bin'))}return m.tokenize(s)}
