// Frozen exported weights/reference logits, actual JS features and decoding.
// Predetermined sample and near-margin threshold checks. For span DP, evaluate
// actual JS on fixed 100 rows/set. A mismatch triggers exact replay for that control/set.
import fs from 'node:fs';import {verify,load} from './model.mjs';import {legal,tokenizeOther} from './features.mjs';import {combine} from './variant.mjs';import {createHybrid} from './hybrid-v3/q4.mjs';import {createLex} from './lex/lookup.mjs';
const f=verify(),variants=f.variants,ids=[...new Set(variants.flatMap(v=>v.parts))],models=Object.fromEntries(ids.map(id=>[id,load(id)]));
const tableBuf=fs.readFileSync('models/span.bin'),table=new Int8Array(tableBuf.buffer,tableBuf.byteOffset,tableBuf.byteLength);const hc=JSON.parse(fs.readFileSync('hybrid-v3/config.json')),hybrid=createHybrid(hc,Object.fromEntries(Object.keys(hc.arrays).map(k=>[k,fs.readFileSync('hybrid-v3/'+k+'.q4')])));const lex=variants.some(v=>v.lexWeight)?createLex(fs.readFileSync('lex/words.bloom')):null;const comps=Object.fromEntries(variants.map(v=>[v.id,combine(v,models,table,hybrid,lex)])),stats={};
function f32(p){const b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)}
for(const set of process.argv.slice(2)){
 const rows=fs.readFileSync('bench-cache/'+set+'.rows.jsonl','utf8').trim().split('\n').map(JSON.parse),scores=Object.fromEntries(ids.map(id=>[id,f32('bench-cache/'+set+'.'+id+'.logits.bin')])),out=Object.fromEntries(variants.map(v=>[v.id,[]]));let fixedChecks=0,near=0,changed=0;const needFull=new Set(),fixedMismatches={},nearMismatches={};
 const fixed=new Set(Array.from({length:Math.min(100,rows.length)},(_,i)=>Math.floor(i*rows.length/Math.min(100,rows.length))));
 for(let k=0;k<rows.length;k++){
  const {id,text,runs}=rows[k],p=Object.fromEntries(variants.map(v=>[v.id,[]]));let border=false;
  for(const r of runs){
   if(!r.thai||r.text.length===1){const q=r.thai?[r.text]:tokenizeOther(r.text);for(const v of variants)p[v.id].push(...q);continue}
   const s=r.text,zs=Object.fromEntries(ids.map(id=>[id,new Float32Array(s.length)]));
   for(const w of r.windows)for(const model of ids){const lo=w.lo-w.start,hi=w.hi-w.start;zs[model].set(scores[model].subarray(w.offset+lo,w.offset+hi),w.lo)}
   for(const v of variants){const z=v.parts.length===0?new Float32Array(s.length):v.parts.length===1?zs[v.parts[0]]:Float32Array.from(zs[v.parts[0]],(a,i)=>(1-v.alpha)*a+v.alpha*zs[v.parts[1]][i]);
    for(let i=1;i<s.length;i++)if(legal(s,i)&&Math.abs(z[i]-v.threshold)<.001)border=true;
    p[v.id].push(...comps[v.id].decode(s,z));
   }
  }
  if(border||fixed.has(k)){
   const js=Object.fromEntries(variants.map(v=>[v.id,comps[v.id].tokenize(text)])),same=variants.every(v=>JSON.stringify(js[v.id])===JSON.stringify(p[v.id]));
   if(fixed.has(k))fixedChecks++;
   if(border){near++;if(!same)changed++}
   for(const v of variants){
    if(JSON.stringify(js[v.id])!==JSON.stringify(p[v.id])){
     if(fixed.has(k)&&!border){needFull.add(v.id);fixedMismatches[v.id]=(fixedMismatches[v.id]||0)+1}
     if(border)nearMismatches[v.id]=(nearMismatches[v.id]||0)+1
    }
    p[v.id]=js[v.id]
   }
  }
  for(const v of variants){if(p[v.id].join('')!==text)throw Error('not lossless');out[v.id].push(JSON.stringify({id,tokens:p[v.id]}))}
 }
 // Never use a sampled reference mismatch as an excuse to alter weights or thresholds.
 // Re-evaluate that control on every row of the affected set using actual JS.
 for(const key of needFull){console.log('Exact JS fallback for control',key,set);out[key]=rows.map(r=>{const tokens=comps[key].tokenize(r.text);if(tokens.join('')!==r.text)throw Error('not lossless');return JSON.stringify({id:r.id,tokens})})}
 for(const v of variants){fs.mkdirSync('predictions/'+v.id,{recursive:true});fs.writeFileSync('predictions/'+v.id+'/'+set+'.jsonl',out[v.id].join('\n')+'\n')}
 stats[set]={lines:rows.length,fixedChecks,near,changed,fixedMismatches,nearMismatches,fullJSControls:[...needFull]};console.log(set,stats[set]);
}
fs.writeFileSync('models/results-backend-parity.json',JSON.stringify(stats,null,2));
