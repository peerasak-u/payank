import {tokenize,segments} from './runtime.mjs';
const signed=b=>new Int8Array(b.buffer,b.byteOffset,b.byteLength);
export function createTokenizer(config,baseWeights,stats,weights,spanWeights=null){
 if(baseWeights.byteLength!==262144||stats.byteLength!==262144||weights.byteLength!==config.n)throw Error('wrong model asset length')
 if(config.spanN&&spanWeights?.byteLength!==config.spanN)throw Error('wrong span asset length')
 const m={...config,base:{...config.base,weights:signed(baseWeights)},weights:signed(weights),...(config.spanN?{spanWeights:signed(spanWeights)}:{})}
 return {tokenize:s=>tokenize(s,m,stats),segment:s=>segments(s,m,stats)}
}
