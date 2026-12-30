import {runs,legal,tokenizeOther} from './features.mjs';import {decodeRun} from './span.mjs';
export function combine(v,models,table,hybrid=null,lex=null){
 function logits(text){if(!v.parts.length)return new Float32Array(text.length);const x=models[v.parts[0]].logits(text);if(v.parts.length>1){const y=models[v.parts[1]].logits(text);for(let i=0;i<x.length;i++)x[i]=Math.fround((1-v.alpha)*x[i]+v.alpha*y[i]);}return x}
 function decode(s,z){if(v.kind==='hybrid'){const q=hybrid.logits(s);return hybrid.decodeWith(q,z,v.alpha,v.threshold,0,lex,v.lexWeight||0)}if(v.lambda)return decodeRun(s,z,table,v);const q=[];let a=0;for(let i=1;i<s.length;i++)if(legal(s,i)&&z[i]>v.threshold){q.push(s.slice(a,i));a=i}q.push(s.slice(a));return q}
 function tokenize(text){const out=[];for(const r of runs(text))out.push(...(r.thai?decode(r.text,logits(r.text)):tokenizeOther(r.text)));return out}
 function segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return {text,start,end}})}
 return {logits,decode,tokenize,segment}
}
