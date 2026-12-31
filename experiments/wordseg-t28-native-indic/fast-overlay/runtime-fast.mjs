import fs from 'node:fs';
import {features,H} from './features-fast.mjs';
import {runs} from './base/syllable-features.mjs';
import {other} from './base/rules.mjs';
import {learnedPost} from './learned-abbr.mjs';
export function createModel(cfg,weightBytes){
 const w=new Int8Array(weightBytes.buffer,weightBytes.byteOffset,weightBytes.length);
 if(w.length!==H)throw Error('wrong weight size');
 function boundary(text){
  const z=new Float32Array(text.length).fill(-Infinity);
  for(const {t,f} of features(text,cfg.features>41)){
   let p=0;for(let j=0;j<cfg.features;j++)p+=w[f[j]];
   z[t]=p*cfg.scale+cfg.bias;
  }return z;
 }
 function tokenize(text){
  const out=[];for(const q of runs(text)){
   if(!q.thai){out.push(...other(q.text,{name:'mixed'}));continue}
   let a=0;const z=boundary(q.text);for(let i=1;i<z.length;i++)if(z[i]>cfg.threshold){out.push(q.text.slice(a,i));a=i}out.push(q.text.slice(a));
  }return /[.ฯ]/u.test(text)?learnedPost(out):out;
 }
 return {tokenize,boundary}
}
let m;export function tokenize(s){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url));m=createModel(JSON.parse(read('result.json')),read('weights.bin'))}return m.tokenize(s)}
