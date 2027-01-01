import assert from 'node:assert/strict';import{decode}from'./decoder.mjs';
let seed=12345;function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
function brute(z,t,w){let p=[0];for(let i=1;i<z.length;i++)if(Number.isFinite(z[i]))p.push(i);p.push(z.length);let best=-Infinity;for(let mask=0;mask<2**(p.length-2);mask++){let a=0,v=0;for(let i=1;i<p.length;i++)if(i===p.length-1||(mask>>>(i-1)&1)){v+=w[Math.min(w.length,i-a)-1];if(i<p.length-1)v+=z[p[i]]-t;a=i}best=Math.max(best,v)}return best}
function value(z,t,w,a){const p=[0];for(let i=1;i<z.length;i++)if(Number.isFinite(z[i]))p.push(i);p.push(z.length);let i=0,v=0;for(const x of [...a,z.length]){const j=p.indexOf(x);assert(j>i);v+=w[Math.min(w.length,j-i)-1];if(x<z.length)v+=z[x]-t;i=j}return v}
for(let k=0;k<300;k++){const z=Array.from({length:1+Math.floor(r()*15)},()=>r()<.2?-Infinity:r()*4-2),w=Array.from({length:8},()=>r()*2-1),t=r()-.5;const a=decode(z,t,w);assert(Math.abs(value(z,t,w,a)-brute(z,t,w))<1e-8);assert.deepEqual(decode(z,t,w.map(()=>0)),z.map((x,i)=>i&&x>t?i:0).filter(Boolean))}
console.log('300 random exact brute-force parity, zero-penalty equivalence, long-tail cases included')
