import fs from'node:fs';import{createGrammar,unpackGrammar}from'./markov-runtime.mjs';import{sequences}from'./sequence.mjs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url)),meta=JSON.parse(read('binary-wordness-packed.json')),g=createGrammar(unpackGrammar(meta,read('binary-wordness-packed.bin'))),cal=JSON.parse(read('geometry-calibration.json'));
const cache=new Map,clamp=(v)=>Math.max(-8,Math.min(8,v));
export function wordness(t){
 if(t.length<2||t.length>20)return [0,0];
 let a=cache.get(t);if(a)return a;
 const seq=sequences(t),k=seq[3].length/3;if(k<1||k>6)return[0,0];
 const z=g.scoreSequences(seq,2),p=z[1].reduce((s,v,i)=>s+v-z[0][i],0)/4;
 a=[clamp((p-cal.globalThreshold)/cal.globalIQR),clamp((p-(cal.centers[t.length+':'+k]??cal.globalThreshold))/cal.globalIQR)];cache.set(t,a);return a
}
