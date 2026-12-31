import fs from 'node:fs';
import {createExpertModel} from './package/runtime.mjs';
import {runs,syllableFeatures} from './package/base/syllable-features.mjs';
import {profiles} from './package/profile.mjs';
const p='./package/',read=f=>fs.readFileSync(p+f),cfg=JSON.parse(read('result.json')),m=createExpertModel(cfg,read('experts.bin'),read('router.bin'),JSON.parse(read('base/result.json')),read('base/weights.bin'));
const files=process.argv.slice(2),load=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
for(let g=0;g<files.length;g++){
 const input=load(files[g]),out=fs.createWriteStream(g===0?'train-profile.jsonl':'dev-profile.jsonl');let count=0,selected=0;
 for(let row=0;row<input.length;row++){
  const r=input[row],src=r.source||'unknown';
  if(g===0&&!(/reviewed|^authored-/.test(src)||r.qualityReviewed===true))continue;
  if(!r.tokens||r.tokens.join('')!==r.text||r.text.length>600)continue;
  selected++;const words=[];let off=0;for(const w of r.tokens){words.push({a:off,b:off+w.length});off+=w.length}
  for(const run of runs(r.text)){
   if(!run.thai||run.text.length<2)continue;
   const {z,delta}=m.boundary(run.text),sy=syllableFeatures(run.text).sy,pr=profiles(run.text,z,delta,cfg,sy);
   let k=0;
   for(const f of pr){const t=run.start+f.t;while(k+1<words.length&&words[k].b<=t)k++;
    const w=words[k],start=Math.max(0,w.a-run.start),end=Math.min(run.text.length,w.b-run.start);
    const len=sy.reduce((n,s)=>n+ +(s.start<end&&s.end>start),0);
    const l=Math.min(3,Math.max(1,len))-1,y=+(w.a===t);
    out.write(JSON.stringify({row,t,y,tag:y*3+l,score:f.score,x:f.x,source:src})+'\n');count++;
   }
  }
 }
 out.end(); console.log({file:files[g],selected,count});
}
