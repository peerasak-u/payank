// Learned contextual span prior, no external lexicon. Base boundary logits are fixed.
import {featureMatrix,legal} from './features.mjs';import {candidates,spanScore} from './span.mjs';
export const N=1<<18;
const mix=x=>{x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^(x>>>16))>>>0};
const tag=(k,v)=>mix(Math.imul(k+1,0x9e3779b1)^v);
export function contextOf(s){
 const x=featureMatrix(s,true),sy=new Uint16Array(s.length+1);
 for(let i=0;i<s.length;i++)sy[i+1]=sy[i]+(x[i*6+4]===1?1:0);
 return {s,x,sy};
}
export function feats(c,i,j,a,b){
 const {s,x,sy}=c,n=s.length,k=j-i,cl=i>0?s.charCodeAt(i-1):0,cr=j<n?s.charCodeAt(j):0,fl=s.charCodeAt(i),fr=s.charCodeAt(j-1);
 const sl=x[i*6+3],sr=x[(j-1)*6+3],start=x[i*6+4]===1?1:0,end=x[(j-1)*6+5]===1?1:0,sc=Math.min(7,sy[j]-sy[i]);
 return [tag(0,a),tag(1,b),tag(2,k|(start<<5)|(end<<6)|(sc<<7)),tag(3,fl|(fr<<16)),tag(4,a^Math.imul(cl+1,0x85ebca6b)),tag(5,b^Math.imul(cr+1,0xc2b2ae35)),tag(6,fl^(cl<<16)),tag(7,fr^(cr<<16)),tag(8,sl|(sr<<16)),tag(9,sl^Math.imul(cl+1,65537)),tag(10,sr^Math.imul(cr+1,65537)),tag(11,(k<<16)^cl^(cr<<4))];
}
export const rawScore=(w,f)=>{let a=0;for(const x of f)a+=w[x&(N-1)]*(x>>>31?-1:1);return a};
export function decode(s,z,w,scale,count,{threshold,lambda,mu}){
 const n=s.length,c=lambda?contextOf(s):null,best=new Float64Array(n+1).fill(-Infinity),back=new Int32Array(n+1).fill(-1);best[0]=0;
 for(let i=0;i<n;i++)if(legal(s,i)&&Number.isFinite(best[i]))for(const [j,a,b] of candidates(s,i)){
  const v=best[i]+(i===0?0:z[i]-threshold)+(lambda?lambda*scale*rawScore(w,feats(c,i,j,a,b)):0)+(mu?mu*spanScore(count,a,b):0);
  if(v>best[j]){best[j]=v;back[j]=i}
 }
 if(back[n]<0){const out=[];let a=0;for(let i=1;i<n;i++)if(legal(s,i)&&z[i]>threshold){out.push(s.slice(a,i));a=i}out.push(s.slice(a));return out}
 const out=[];for(let j=n;j>0;){const i=back[j];if(i<0)throw Error('broken path');out.push(s.slice(i,j));j=i}return out.reverse();
}
