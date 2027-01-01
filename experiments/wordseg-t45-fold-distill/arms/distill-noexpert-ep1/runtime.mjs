import fs from'node:fs';import{createModel}from'./base/runtime.mjs';import{runs,syllableFeatures}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';
export function createExpertModel(cfg,ew,rw,baseCfg,bw){
 const base=createModel(baseCfg,bw);
 function boundary(text){const z=base.boundary(text);return{z,delta:new Float32Array(z.length)}}
 function tokenize(text){const out=[];for(const q of runs(text)){if(!q.thai){out.push(...other(q.text,{name:'mixed'}));continue}const {z,delta}=boundary(q.text),th=cfg.threshold;let a=0;for(let i=1;i<z.length;i++)if(z[i]+cfg.lambda*delta[i]>th){out.push(q.text.slice(a,i));a=i}out.push(q.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}
 return{boundary,tokenize}
}
let m=null;export function tokenize(s){if(!m){const r=f=>fs.readFileSync(new URL(f,import.meta.url));m=createExpertModel(JSON.parse(r('result.json')),r('experts.bin'),r('router.bin'),JSON.parse(r('base/result.json')),r('base/weights.bin'))}return m.tokenize(s)}
