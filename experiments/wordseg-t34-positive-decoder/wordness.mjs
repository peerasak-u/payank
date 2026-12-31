import fs from 'node:fs';
import {createGrammar,unpackGrammar} from '../arena-t34-orthographic-sequence/markov-runtime.mjs';
import {sequences} from '../arena-t34-orthographic-sequence/sequence.mjs';
const p=new URL('../arena-t34-orthographic-sequence/',import.meta.url);
const js=f=>JSON.parse(fs.readFileSync(new URL(f,p)));
const G=createGrammar(unpackGrammar(js('binary-wordness-packed.json'),fs.readFileSync(new URL('binary-wordness-packed.bin',p))));
const M=js('merge-split-aggregate.json');const penalty=M.arms.positive_loglikelihood.threshold;
const O=createGrammar(js('origin-boundary-grammar.json'));const originPenalty=M.arms.origin_mixture.threshold;
// Word candidate path weight equals sum of per-word log likelihood + fixed fit-derived
// per-word penalty. For two-span merge, score(whole)-score(left)-score(right)=raw delta-penalty.
export function wordness(t){
 const q=sequences(t),u=G.scoreSequences(q,2),p=O.scoreSequences(q,2),len=q.map(x=>x.length+1),sum=z=>z.reduce((a,b,i)=>a+b*len[i],0)/4;
 const origin=p.map(sum),max=Math.max(...origin),mix=max+Math.log(origin.reduce((n,x)=>n+Math.exp(x-max),0)/origin.length);
 return [sum(u[1])+penalty,mix+originPenalty];
}
