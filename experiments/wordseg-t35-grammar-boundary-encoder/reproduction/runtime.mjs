import fs from'node:fs';import{features,H}from'./features.mjs';import{createSpanScorer}from'./span-grammar.mjs';
import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';import{other}from'../arena-t25-nodict-contrast/package/base/rules.mjs';import{learnedPost}from'../arena-t25-nodict-contrast/package/learned-abbr.mjs';
export function createModel(cfg,bytes){
 const w=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length);if(w.length!==H)throw Error('weight size');
 function boundary(s,scorer=null){const z=new Float32Array(s.length).fill(-Infinity);if(cfg.arm==='grammar'&&!scorer)scorer=createSpanScorer(new Map);
  for(const{t,f}of features(s,cfg.arm,scorer)){let a=0;for(const i of f)a+=w[i];z[t]=a*cfg.scale+cfg.bias}return z;
 }
 function tokenize(text){const out=[],scorer=cfg.arm==='grammar'?createSpanScorer(new Map):null;for(const r of runs(text)){if(!r.thai){out.push(...other(r.text,{name:'mixed'}));continue}const z=boundary(r.text,scorer);let a=0;for(let i=1;i<z.length;i++)if(z[i]>cfg.threshold){out.push(r.text.slice(a,i));a=i}out.push(r.text.slice(a))}
 return /[.ฯ]/u.test(text)?learnedPost(out):out}
 return{boundary,tokenize}
}
let m=null;export function tokenize(s){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url));m=createModel(JSON.parse(read('result.json')),read('weights.bin'))}return m.tokenize(s)}
