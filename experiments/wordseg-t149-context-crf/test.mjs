import assert from 'node:assert/strict';
import{context,decode,SIZE,NU,Q}from'./crf.mjs';
let seed=9283;
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let n=1;n<=10;n++)for(let it=0;it<100;it++){
 let z=Float32Array.from({length:n+2},(_,i)=>i&&r()>.25?Math.round((r()-.5)*40)/8:-Infinity);
 let t=.25, sy=[{start:0,end:z.length}];
 const w=Int8Array.from({length:SIZE},()=>Math.floor(r()*31)-15),{p,u,k}=context(z,t,sy);
 const score=b=>p.reduce((s,pi,i)=>s+(b[i]?z[pi]-t+w[u[i]]/Q+(i&&b[i-1]?w[NU+k[i]]/Q:0):0),0);
 let best=-Infinity;
 for(let x=0;x<2**p.length;x++)best=Math.max(best,score(p.map((_,i)=>(x>>i)&1)));
 let cuts=decode(z,t,sy,w);
 assert.equal(score(p.map(pi=>cuts.includes(pi)?1:0)),best);
 assert.deepEqual(decode(z,t,sy,new Int8Array(SIZE)),p.filter(pi=>z[pi]>t));
}
console.log('1000 synthetic exhaustive sequence tests passed; zero residual equals strict threshold.');
