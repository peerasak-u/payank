export const TH=-.3,U=1.2,MAXARC=4,MAXSPAN=24;
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
const cons=c=>/[ก-ฮ]/u.test(c),pre=c=>/[เแโใไ]/u.test(c),vowel=c=>/[ะาำๅัิีึืุู็]/u.test(c),silent=c=>/[์ฺ๎]/u.test(c),coda=c=>/[กขคฆงจชซฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสฬญ]/u.test(c);
function desc(z,text,a,b){
 const L=b-a;let v=0,run=0,R=0,S=0,m=-4;
 for(let k=a;k<b;k++){const c=text[k];v+=+(pre(c)||vowel(c));S|=+silent(c);if(cons(c)){run++;R=Math.max(R,run)}else run=0;if(k>a&&Number.isFinite(z[k]))m=Math.max(m,clip(z[k]-TH,-4,4))}
 const common=[Math.log1p(Math.min(L,24))/Math.log(25),+(L>=7),v/L,R/L,+S,m/4];
 return {left:[...common,a===0?1:clip(z[a]-TH,-4,4)/4,+coda(text[b-1])],right:[...common,b===text.length?1:clip(z[b]-TH,-4,4)/4,+pre(text[a])]};
}
export function graph(z,text){
 const n=z.length,base=[0];for(let i=1;i<n;i++)if(z[i]>TH)base.push(i);base.push(n);
 const nodes=[0],baseNodes=[0];for(let k=1;k<base.length;k++){const l=base[k-1],r=base[k];let best=-1,m=-Infinity;for(let i=l+1;i<r;i++)if(Number.isFinite(z[i])&&z[i]-TH>=-U&&z[i]>m){best=i;m=z[i]}if(best!==-1)nodes.push(best);nodes.push(r);baseNodes.push(nodes.length-1)}
 const baseSet=new Set(base),edges=nodes.map(()=>[]),incoming=nodes.map(()=>[]),arcs=[],baseArcs=[];
 const nbase=new Uint32Array(n+1),nstrong=new Uint32Array(n+1);for(let i=0;i<n;i++){const v=z[i]-TH;nbase[i+1]=nbase[i]+ +(i!==0&&baseSet.has(i));nstrong[i+1]=nstrong[i]+ +(i!==0&&baseSet.has(i)&&v>U)}
 const bp=new Map(base.slice(1).map((r,i)=>[base[i]+':'+r,i]));
 for(let j=0;j<nodes.length-1;j++)for(let i=j+1;i<nodes.length&&i-j<=MAXARC;i++){
  const a=nodes[j],b=nodes[i],idx=bp.get(a+':'+b),baseArc=idx!==undefined,insideBase=nbase[b]-nbase[a+1],insideStrong=nstrong[b]-nstrong[a+1];
  if(!baseArc&&(b-a>MAXSPAN||insideBase>1||insideStrong>0))continue;
  const e={id:arcs.length,j,i,a,b,base:baseArc,energy:b===n?0:z[b]-TH};
  Object.assign(e,desc(z,text,a,b));
  arcs.push(e);edges[j].push(e);incoming[i].push(e);
  if(baseArc)baseArcs[idx]=e.id;
 }
 if(baseArcs.length!==base.length-1||baseArcs.some(v=>v===undefined)||edges.some(v=>v.length>4)||incoming.some(v=>v.length>4))throw Error('baseline graph/bound');
 return {nodes,edges,incoming,arcs,baseArcs,baseNodes,baseline:base};
}
function lex(a,b,G){for(let i=0;i<Math.min(a.length,b.length);i++){let d=G.arcs[a[i]].b-G.arcs[b[i]].b;if(d)return d}return a.length-b.length}
export function preferences(G,gold,start){
 const a=G.arcs,base=G.baseArcs,out=[];for(let s=0;s<base.length;s++){
  const end=Math.min(s+3,base.length),l=G.baseNodes[s],r=G.baseNodes[end],basePath=base.slice(s,end);
  const u=p=>p.reduce((v,id)=>v+20*gold.has((start+a[id].a)+':'+(start+a[id].b))-9,0);
  const energy=p=>p.reduce((v,id)=>v+a[id].energy,0);
  const bu=u(basePath),be=energy(basePath),paths=[];
  function dfs(j,p){if(j===r){paths.push(p);return}for(const e of G.edges[j])if(e.i<=r)dfs(e.i,[...p,e.id])}
  dfs(l,[]);if(paths.length>32||!paths.some(p=>p.join(',')===basePath.join(',')))throw Error('bounded path enumeration');
  let best=null,bad=null;
  for(const p of paths){let q=u(p),e=energy(p);if(q>bu&&(!best||q>best.q||q===best.q&&(e>best.e||e===best.e&&lex(p,best.p,G)<0)))best={p,q,e};
   if(q<bu&&(!bad||e>bad.e||e===bad.e&&lex(p,bad.p,G)<0))bad={p,q,e}}
  const around=p=>[...(s?[base[s-1]]:[]),...p,...(end<base.length?[base[end]]:[])];
  if(best)out.push({positive:true,preferred:around(best.p),other:around(basePath),baseDelta:best.e-be});
  if(bad)out.push({positive:false,preferred:around(basePath),other:around(bad.p),baseDelta:be-bad.e});
 }
 return out;
}
export function decode(z,text,weights,meanL,meanR,mode='pair'){
 const G=graph(z,text),n=G.nodes.length;
 // Trivial graph no alternative, zero weights exact.
 if(G.arcs.length===G.baseArcs.length||weights.every(w=>w===0))return G.baseline;
 const v=new Float64Array(G.arcs.length).fill(-Infinity),prev=new Int32Array(G.arcs.length).fill(-1),tie=new Int32Array(G.arcs.length);
 const cache=G.arcs.map(e=>{
  const l=e.left.map((x,j)=>x-meanL[j]),r=e.right.map((x,j)=>x-meanR[j]),dot=new Float64Array(8);
  for(let a=0;a<8;a++)for(let b=0;b<8;b++)dot[b]+=l[a]*weights[a*8+b];
  let x=0;for(let b=0;b<8;b++)x+=dot[b]*r[b];
  return{r,dot,arc:.5*Math.tanh(2*x)};
 });
 function pair(a,b){if(mode==='arc')return .5*(cache[a].arc+cache[b].arc);let x=0;for(let j=0;j<8;j++)x+=cache[a].dot[j]*cache[b].r[j];return .5*Math.tanh(2*x)}
 for(let j=0;j<n-1;j++)for(const e of G.edges[j]){
  if(j===0){v[e.id]=e.energy;tie[e.id]=+e.base;continue}
  for(const f of G.incoming[j])if(Number.isFinite(v[f.id])){const nv=v[f.id]+e.energy+pair(f.id,e.id),nt=tie[f.id]+ +e.base;if(nv>v[e.id]||nv===v[e.id]&&nt>tie[e.id]){v[e.id]=nv;tie[e.id]=nt;prev[e.id]=f.id}}
 }
 let best=-1;for(const e of G.incoming[n-1])if(best<0||v[e.id]>v[best]||v[e.id]===v[best]&&tie[e.id]>tie[best])best=e.id;if(best<0||!Number.isFinite(v[best]))throw Error('decode unreachable');
 const cuts=[];for(let id=best;id>=0;id=prev[id])cuts.push(G.arcs[id].b);cuts.push(0);cuts.reverse();return cuts;
}
