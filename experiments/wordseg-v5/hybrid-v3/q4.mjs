import {refine,decode,runs,legal,gapCandidates,gapSpanFeatures,featuresScore} from './runtime.mjs';import {tokenizeOther} from './base/v1-runtime.mjs';
export function unpack(a,t){const out=t.dtype==='u8'?new Uint8Array(t.n):new Int8Array(t.n),cb=t.codebook;for(let i=0;i<t.n;i++)out[i]=cb[(a[i>>1]>>((i&1)*4))&15];let p=t.n/2;for(let i=0;i<t.exceptions;i++){const j=a[p]|(a[p+1]<<8)|(a[p+2]<<16);out[j]=a[p+3];p+=4}return out}
export function createHybrid(config,arrays){const w=Object.fromEntries(Object.entries(config.arrays).map(([k,t])=>[k,unpack(arrays[k],t)])),stats=w.stats,m={...config,base:{...config.base,weights:w.base},weights:w.residual,spanWeights:w.span};
 function logits(s){return refine(s,m,stats)}
 function decodeWith(q,z,alpha,threshold,bias=0,lex=null,lexWeight=0){const out=q.out.slice();for(let i=1;i<q.s.length;i++)if(legal(q.s,i))out[i]=(1-alpha)*out[i]+alpha*z[i]-threshold;
 const c=gapCandidates({...q,out},m.prune),sc=new Float64Array(c.length).fill(-Infinity),back=new Int32Array(c.length).fill(-1);sc[0]=0;const cache=q.spanCache??=new Map();
 for(let j=1;j<c.length;j++)for(let i=j-1;i>=0;i--){if(c[j]-c[i]>24&&i<j-1)break;const edge=j===c.length-1?0:out[c[j]]+m.bias+bias,key=c[i]*(q.s.length+1)+c[j];let span=cache.get(key);if(span===undefined){span=featuresScore(gapSpanFeatures(q,c[i],c[j],stats),m.spanWeights)*m.spanScale*m.lambda;cache.set(key,span)}let lexical=0;if(lex&&lexWeight){const lc=q.lexCache??=new Map();lexical=lc.get(key);if(lexical===undefined){lexical=lex(q.s,c[i],c[j]);lc.set(key,lexical)}}const val=sc[i]+edge+span+lexWeight*lexical;if(val>sc[j]){sc[j]=val;back[j]=i}}
 const tok=[];for(let j=c.length-1;j>0;){const i=back[j];if(i<0)throw Error('disconnected');tok.push(q.s.slice(c[i],c[j]));j=i}return tok.reverse();}
 function tokenize(text){const out=[];for(const r of runs(text))out.push(...(r.thai?decode(logits(r.text),m,stats):tokenizeOther(r.text)));return out}
 return {logits,decodeWith,tokenize}
}
