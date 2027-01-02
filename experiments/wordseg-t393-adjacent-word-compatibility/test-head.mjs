import {graph,decode,preferences} from './head.mjs';
let state=39101;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32};
let tests=0,paths=0,maxErr=0;
for(let t=0;t<300;t++){
 const n=2+Math.floor(rnd()*9),text='ก'.repeat(n),z=new Float32Array(n).fill(-Infinity);for(let i=1;i<n;i++)if(rnd()>.2)z[i]=rnd()*4-2.3;
 const G=graph(z,text),w=Array.from({length:64},()=>rnd()*2-1),ml=Array.from({length:8},()=>rnd()),mr=Array.from({length:8},()=>rnd());let all=[];
 function dfs(j,p){if(j===G.nodes.length-1){all.push(p);return}for(const e of G.edges[j])dfs(e.i,[...p,e])}dfs(0,[]);
 const f=(a,b)=>{let x=0;for(let i=0;i<8;i++)for(let j=0;j<8;j++)x+=(a.left[i]-ml[i])*w[i*8+j]*(b.right[j]-mr[j]);return .5*Math.tanh(2*x)};
 for(const mode of ['pair','arc']){
  const score=p=>p.reduce((v,e)=>v+e.energy,0)+p.slice(1).reduce((v,e,j)=>v+(mode==='pair'?f(p[j],e):.5*(f(p[j],p[j])+f(e,e))),0);
  const best=Math.max(...all.map(score)),cut=decode(z,text,w,ml,mr,mode),chosen=all.find(p=>[0,...p.map(e=>e.b)].join(',')===cut.join(','));
  if(!chosen)throw Error('path illegal');const err=Math.abs(score(chosen)-best);if(err>1e-8)throw Error('DP exact max');maxErr=Math.max(maxErr,err);tests++;paths+=all.length;
 }
 if(decode(z,text,Array(64).fill(0),ml,mr).join(',')!==G.baseline.join(','))throw Error('zero head');
 const gold=new Set(G.arcs.filter(()=>rnd()<.3).map(e=>e.a+':'+e.b));preferences(G,gold,0);
}
console.log({tests,paths,maxErr,zeroChecks:300,windowChecks:300})
