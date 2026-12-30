// Reference inference plus fixed-index JS cross-check. Every row with a
// decision margin within 0.001 of any threshold is decoded with actual JS.
// Fail if any sampled non-borderline result differs (never tune from scores).
import fs from 'node:fs';import {verify,load,ids} from './model.mjs';import {legal,tokenizeOther} from './features.mjs';import {predictAll} from './runtime.mjs';
verify();const a=load('char'),b=load('syllable'),e=load('ensemble'),allStats={};
function f32(p){const b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)}
for(const set of process.argv.slice(2)){
 const rows=fs.readFileSync('bench-cache/'+set+'.rows.jsonl','utf8').trim().split('\n').map(JSON.parse),az=f32('bench-cache/'+set+'.char.logits.bin'),bz=f32('bench-cache/'+set+'.syllable.logits.bin'),out=Object.fromEntries(ids.map(id=>[id,[]]));
 let recompute=0,checks=0,changed=0,nonBorderlineDifferences=0;
 // Evenly spaced predetermined 100-row check positions per set.
 const fixed=new Set(Array.from({length:Math.min(100,rows.length)},(_,i)=>Math.floor(i*rows.length/Math.min(100,rows.length))));
 for(let k=0;k<rows.length;k++){
  const {id,text,runs}=rows[k],p={char:[],syllable:[],ensemble:[]};let border=false;
  for(const r of runs){
   if(!r.thai){const q=tokenizeOther(r.text);for(const k of ids)p[k].push(...q);continue}
   const s=r.text;if(s.length===1){for(const k of ids)p[k].push(s);continue}
   const x=new Float32Array(s.length),y=new Float32Array(s.length);
   for(const w of r.windows){const lo=w.lo-w.start,hi=w.hi-w.start;x.set(az.subarray(w.offset+lo,w.offset+hi),w.lo);y.set(bz.subarray(w.offset+lo,w.offset+hi),w.lo)}
   for(const [key,th] of [['char',a.cfg.threshold],['syllable',b.cfg.threshold],['ensemble',e.cfg.threshold]]){
    let j=0;for(let i=1;i<s.length;i++)if(legal(s,i)){
     const v=key==='char'?x[i]:key==='syllable'?y[i]:Math.fround((1-e.cfg.alpha)*x[i]+e.cfg.alpha*y[i]);
     if(Math.abs(v-th)<.001)border=true;
     if(v>th){p[key].push(s.slice(j,i));j=i}
    }p[key].push(s.slice(j))
   }
  }
  let result=p;
  if(border||fixed.has(k)){
   const js=predictAll(text,a,b,e.cfg);const same=ids.every(id=>JSON.stringify(js[id])===JSON.stringify(p[id]));
   if(border){recompute++;if(!same)changed++;result=js}
   if(fixed.has(k)){checks++;if(!same&&!border)nonBorderlineDifferences++}
  }
  for(const id of ids){const tokens=result[id];if(tokens.join('')!==text)throw Error('not lossless');out[id].push(JSON.stringify({id:rows[k].id,tokens}))}
 }
 if(nonBorderlineDifferences)throw Error('Non-borderline JS mismatch: '+set+' '+nonBorderlineDifferences);
 for(const id of ids){fs.mkdirSync('predictions/'+id,{recursive:true});fs.writeFileSync('predictions/'+id+'/'+set+'.jsonl',out[id].join('\n')+'\n')}
 allStats[set]={lines:rows.length,jsFixedRows:checks,nearThresholdRecomputedRows:recompute,nearThresholdChangedRows:changed,nonBorderlineDifferences};console.log(set,allStats[set])
}
fs.writeFileSync('models/results-backend-parity.json',JSON.stringify(allStats,null,2))
