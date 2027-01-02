import fs from 'node:fs';import{chain377}from'./chain.mjs';
let rng=37701;function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2**32}
const bucket=n=>n<=2?0:n<=4?1:2;
let err=0;
for(let i=0;i<1000;i++){
 let n=Math.floor(random()*9),l=1,ps=[];for(let j=0;j<n;j++){l+=1+Math.floor(random()*6);ps.push(l)}l+=1+Math.floor(random()*6);
 const z=new Float32Array(l).fill(-Infinity),w=Array.from({length:24},()=>random()-.5);ps.forEach(p=>z[p]=random()*5-2.5);
 const out=chain377(z.slice(),w,-.3),zero=chain377(z.slice(),Array(24).fill(0),-.3);
 if(ps.some(p=>(zero[p]>-.3)!==(z[p]>-.3)))throw Error('zero');
 const score=y=>{if(!n)return 0;let v=w[12+2*bucket(ps[0])+y[0]]+w[18+2*bucket(l-ps[n-1])+y[n-1]];for(let j=0;j<n;j++){v+=y[j]*(z[ps[j]]+.3);if(j)v+=w[4*bucket(ps[j]-ps[j-1])+2*y[j-1]+y[j]]}return v;};
 let best=-Infinity;for(let s=0;s<(1<<n);s++)best=Math.max(best,score(ps.map((_,j)=>(s>>j)&1)));
 err=Math.max(err,Math.abs(best-score(ps.map(p=>+(out[p]>-.3)))));
}
if(err>1e-10)throw Error('DP parity '+err);
fs.writeFileSync('decode-parity.json',JSON.stringify({syntheticCases:1000,maxObjectiveError:err,zeroParity:true})+'\n');console.log(err);
