import {windows,enumerate,decode,TH} from './local.mjs';import{graph}from'../T393-adjacent-word-compatibility/head.mjs';
let state=39800;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32};let tests=0,paths=0,maxErr=0;
function refRestrict(z,text,W){const G=graph(z,text),a=W.nodes[0],b=W.nodes.at(-1);return G.arcs.filter(e=>e.a>=a&&e.b<=b).map(e=>[e.a,e.b,e.base,e.left,e.right])}
for(let t=0;t<1000;t++){
 const n=2+Math.floor(rnd()*20),text='ก'.repeat(n),z=new Float32Array(n).fill(-Infinity);for(let i=1;i<n;i++)if(rnd()>.2)z[i]=rnd()*4-2.3;
 const G=windows(z,text,true),actual=windows(z,text,false),w=Array.from({length:64},()=>rnd()*2-1),ml=Array.from({length:8},()=>rnd()),mr=Array.from({length:8},()=>rnd());let expected=new Set(G.baseline);
 function f(e){let x=0;for(let i=0;i<8;i++)for(let j=0;j<8;j++)x+=(e.left[i]-ml[i])*w[i*8+j]*(e.right[j]-mr[j]);return e.energy+e.weight*.5*Math.tanh(2*x)}
 for(const W of G.windows){
  if(JSON.stringify(W.arcs.map(e=>[e.a,e.b,e.base,e.left,e.right]))!==JSON.stringify(refRestrict(z,text,W)))throw Error('restricted graph parity');
  const all=enumerate(W),score=p=>p.reduce((v,id)=>v+f(W.arcs[id]),0),best=Math.max(...all.map(score)),baseline=score(W.baseIds);
  const chosen=baseline>=best?W.baseIds:all.find(p=>score(p)===best);if(!chosen)throw Error('best missing');
  for(const id of W.baseIds.slice(0,-1))expected.delete(W.arcs[id].b);for(const id of chosen.slice(0,-1))expected.add(W.arcs[id].b);
  tests++;paths+=all.length;
 }
 const cuts=decode(z,text,w,ml,mr);if(cuts.join(',')!==[...expected].sort((a,b)=>a-b).join(',')){
  // floating arithmetic ordering may break non-exact near ties; compare exact objective with tolerance, still verify legal.
  for(const W of G.windows){const a=W.nodes[0],b=W.nodes.at(-1),p=[a,...cuts.filter(c=>a<c&&c<b),b],all=enumerate(W),actual=all.find(ids=>[a,...ids.map(id=>W.arcs[id].b)].join(',')===p.join(','));if(!actual)throw Error('illegal decoded path');const score=x=>x.reduce((v,id)=>v+f(W.arcs[id]),0),err=Math.abs(score(actual)-Math.max(...all.map(score)));if(err>1e-8)throw Error('max path');maxErr=Math.max(maxErr,err)}
 }
 if(decode(z,text,Array(64).fill(0),ml,mr).join(',')!==G.baseline.join(','))throw Error('zero-head parity');
 if(actual.windows.some(W=>!W.nontrivial)||G.windows.filter(W=>W.nontrivial).length!==actual.windows.length)throw Error('skip parity')
}
console.log(JSON.stringify({syntheticRuns:1000,windows:tests,paths,maxErr,zeroHead:1000,restrictedGraphExact:true,skipParity:true}))
