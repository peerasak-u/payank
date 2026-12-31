import fs from'node:fs';import{sequences}from'./sequence.mjs';import{createGrammar,unpackGrammar}from'./markov-runtime.mjs';
let grammar;
export const PENALTY=.5207185538517654;
export function createSpanScorer(cache=new Map){
 if(!grammar){const read=f=>fs.readFileSync(new URL(f,import.meta.url));grammar=createGrammar(unpackGrammar(JSON.parse(read('binary-wordness-packed.json')),read('binary-wordness-packed.bin')))}
 function L(s){let z=cache.get(s);if(z!==undefined)return z;z=grammar.rawClassScore(sequences(s),'1',2);cache.set(s,z);return z}
 return{score:(a,b)=>L(a+b)-L(a)-L(b)-PENALTY,raw:L}
}
