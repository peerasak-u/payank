import fs from 'node:fs';import{marginals}from'./posterior.mjs';
let x=37801;function r(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/2**32}
const bucket=n=>n<=2?0:n<=4?1:2;let max=0,zero=0;
for(let i=0;i<500;i++){
 const n=1+Math.floor(r()*8),pos=[];let at=0;for(let j=0;j<n;j++){at+=1+Math.floor(r()*6);pos.push(at)}let len=at+1+Math.floor(r()*6);
 const z=pos.map(()=>8*r()-4),w=Array.from({length:24},()=>r()-.5),p=marginals(z,pos,len,w),p0=marginals(z,pos,len,Array(24).fill(0)),m=new Float64Array(n);let den=0;
 for(let s=0;s<1<<n;s++){const y=pos.map((_,j)=>(s>>j)&1);let e=w[12+2*bucket(pos[0])+y[0]]+w[18+2*bucket(len-pos[n-1])+y[n-1]];
  for(let j=0;j<n;j++){e+=y[j]*z[j];if(j)e+=w[4*bucket(pos[j]-pos[j-1])+2*y[j-1]+y[j]]}
  const v=Math.exp(e/2);den+=v;for(let j=0;j<n;j++)m[j]+=v*y[j];
 }
 for(let j=0;j<n;j++){max=Math.max(max,Math.abs(p[j]-m[j]/den));zero=Math.max(zero,Math.abs(p0[j]-1/(1+Math.exp(-z[j]/2))));}
}
if(max>1e-12||zero>1e-12)throw Error('posterior parity '+max+' '+zero);
fs.writeFileSync('posterior-parity.json',JSON.stringify({cases:500,maxMarginalAbsError:max,maxZeroSigmoidError:zero})+'\n');console.log(max,zero);
