// Browser-compatible, no Node APIs or Intl.Segmenter. Supply binary model assets.
import {tokenize,segments} from './runtime.mjs';
export function createTokenizer(meta,weights,stats=null,spanWeights=null){
 const signed = b=>b instanceof Int8Array?b:new Int8Array(b.buffer,b.byteOffset,b.byteLength);
 if(weights.byteLength!==meta.n)throw Error('Incorrect boundary weights length');
 if(meta.useStats&&stats?.byteLength!==262144)throw Error('Incorrect statistics length');
 if(meta.spanN&&spanWeights?.byteLength!==meta.spanN)throw Error('Incorrect span weights length');
 const m={...meta,weights:signed(weights),...(meta.spanN?{spanWeights:signed(spanWeights)}:{})};
 return {tokenize:text=>tokenize(text,m,stats),segment:text=>segments(text,m,stats)}
}
