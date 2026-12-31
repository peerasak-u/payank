import fs from 'node:fs';
import {createGrammar} from '../arena-t34-orthographic-sequence/markov-runtime.mjs';
import {orthography} from '../arena-t33-spelling-class/orthography.mjs';
const G=createGrammar(JSON.parse(fs.readFileSync(new URL('../arena-t34-orthographic-sequence/binary-wordness-grammar.json',import.meta.url))));
const a=JSON.parse(fs.readFileSync(new URL('../arena-t34-orthographic-sequence/candidate-aggregate.json',import.meta.url)));
const at0=a.arms.binary_markov_unigram.threshold,at2=a.arms.binary_markov_order2.threshold;
function score(word,o,th){const v=G.scoreWord(word,o);return Math.max(-4,Math.min(4,v[1].reduce((r,x,i)=>r+x-v[0][i],0)/v[1].length-th))}
export function wordness(t){if(t.length<2||t.length>20||orthography(t).syllableCount>6)return [0,0];return [score(t,0,at0),score(t,2,at2)]}
