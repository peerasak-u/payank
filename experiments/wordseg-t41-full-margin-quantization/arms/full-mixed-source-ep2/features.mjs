import{syllableFeatures,legal}from'./base/syllable-features.mjs';
export const NF=20,H=32768,R=4096;
function h(v,ns){let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)}
const c=(s,i)=>s.charCodeAt(i)||0,pack=(a,b)=>a+Math.imul(b,8191);
export function localFeatures(s,features=syllableFeatures(s)){
 const {sy,x,local}=features,out=[];
 for(let i=0;i<sy.length;i++){const r=sy[i],k=i*6;
  for(let p=0;p<r.end-r.start;p++){const t=r.start+p;if(!t||!legal(s,t))continue;
   const l=c(s,t-1),q=c(s,t),l2=c(s,t-2),q2=c(s,t+1),l3=c(s,t-3),q3=c(s,t+2);
   const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1];
   const f=[h(l,1),h(q,2),h(pack(l,l2),3),h(pack(q,q2),4),h(pack(l,q),5),h(pack(pack(l,l2),l3),6),h(pack(pack(q,q2),q3),7),h(pack(pack(l,l2),q),8),h(pack(l,pack(q,q2)),9),h(p,10),h(x[k],11),h(x[k+1],12),h(x[k+2],13),h(x[k+3],14),h(x[k+4],15),h(x[k+5],16),h(pack(p,x[k]),17),h(pack(p,x[k+5]),18),h(a,19),h(b,20)];out.push({t,f})
  }
 }return out
}
