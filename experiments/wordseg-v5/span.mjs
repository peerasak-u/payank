// Word-integrity prior: two independent signed hashed log-odds sketches.
// Not a dictionary: no retrievable strings, unknown spans score 0; soft DP only.
import {legal,runs,tokenizeOther} from './features.mjs';
export const N=131072,MAXSPAN=24,QUANT=16;
const mix=x=>{x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^(x>>>16))>>>0};
export function* candidates(s,start){let a=2166136261,b=0x9e3779b9;for(let end=start+1;end<=Math.min(s.length,start+MAXSPAN);end++){
 const c=s.charCodeAt(end-1);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995);if(legal(s,end))yield [end,mix(a),mix(b)];
}}
export function spanScore(table,a,b){const x=table[a&(N-1)]*(a>>>31?-1:1),y=table[N+(b&(N-1))]*(b>>>31?-1:1);return (x+y)/(2*QUANT)}
export function decodeRun(s,z,table,{threshold,lambda,lenPenalty=0}){
 const n=s.length,best=new Float64Array(n+1),back=new Int32Array(n+1);best.fill(-Infinity);best[0]=0;back.fill(-1);
 for(let i=0;i<n;i++)if(legal(s,i)&&Number.isFinite(best[i])){
  for(const [j,a,b] of candidates(s,i)){
   const v=best[i]+(i===0?0:z[i]-threshold)+lambda*spanScore(table,a,b)+lenPenalty;
   if(v>best[j]){best[j]=v;back[j]=i}
  }
 }
 if(back[n]<0){const out=[];let a=0;for(let i=1;i<n;i++)if(legal(s,i)&&z[i]>threshold){out.push(s.slice(a,i));a=i}out.push(s.slice(a));return out}
 const out=[];for(let j=n;j>0;){const i=back[j];if(i<0)throw Error('bad backtrack');out.push(s.slice(i,j));j=i}return out.reverse();
}
export function withSpan(model,table,cfg){function tokenize(text){let o=[];for(const r of runs(text))o.push(...(r.thai?decodeRun(r.text,model.logits(r.text),table,cfg):tokenizeOther(r.text)));return o}
 return {tokenize,segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return {text,start,end}})}}
}
