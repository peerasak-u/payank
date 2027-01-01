import fs from 'node:fs';import assert from'node:assert/strict';
const src=fs.readFileSync(new URL('trainer.mjs',import.meta.url),'utf8');
const lse=src.slice(src.indexOf('const lse='),src.indexOf('function cuts'));
const objective=src.slice(src.indexOf('function objective('),src.indexOf('const w=new Float64Array(K),m='));
const make=new Function('train','stats','K','RIDGE',lse+objective+'return objective');
let seed=42;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
for(let trial=0;trial<80;trial++){const K=8,n=2+Math.floor(r()*12),u=[0,...Array.from({length:n-2},()=>r()*4-2),0],w=Array.from({length:K},()=>r()*2-1),g=Array(K).fill(0);g[Math.min(K,n-1)-1]++;const train=[{u,g,goldUnary:0}],stats={positions:n-2||1},ridge=.02,fn=make(train,stats,K,ridge),o=fn(w);let Z=0,exp=Array(K).fill(0);for(let mask=0;mask<2**(n-2);mask++){let a=0,v=0,c=Array(K).fill(0);for(let j=1;j<n;j++)if(j===n-1||((mask>>>(j-1))&1)){const k=Math.min(K,j-a)-1;c[k]++;v+=w[k]+u[j];a=j}const q=Math.exp(v);Z+=q;c.forEach((x,k)=>exp[k]+=q*x)}let loss=(Math.log(Z)-g.reduce((a,x,k)=>a+x*w[k],0))/stats.positions+ridge*w.reduce((a,x)=>a+x*x,0)/2;assert(Math.abs(loss-o.loss)<1e-9);for(let k=0;k<K;k++)assert(Math.abs(o.grad[k]-((exp[k]/Z-g[k])/stats.positions+ridge*w[k]))<1e-9)}
console.log('80 random exact brute-force likelihood and gradient parity, including 8+ tail')
