export const TH=-.3,U=1.2,MAXARC=4,MAXSPAN=24;
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
const cons=c=>/[ก-ฮ]/u.test(c),pre=c=>/[เแโใไ]/u.test(c),vowel=c=>/[ะาำๅัิีึืุู็]/u.test(c),silent=c=>/[์ฺ๎]/u.test(c),coda=c=>/[กขคฆงจชซฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสฬญ]/u.test(c);
function desc(z,text,a,b){
 const L=b-a;let v=0,run=0,R=0,S=0,m=-4;
 for(let k=a;k<b;k++){const c=text[k];v+=+(pre(c)||vowel(c));S|=+silent(c);if(cons(c)){run++;R=Math.max(R,run)}else run=0;if(k>a&&Number.isFinite(z[k]))m=Math.max(m,clip(z[k]-TH,-4,4))}
 const common=[Math.log1p(Math.min(L,24))/Math.log(25),+(L>=7),v/L,R/L,+S,m/4];
 return {left:[...common,a===0?1:clip(z[a]-TH,-4,4)/4,+coda(text[b-1])],right:[...common,b===text.length?1:clip(z[b]-TH,-4,4)/4,+pre(text[a])]};
}
export function windows(z,text,force=false){
 const n=z.length,baseline=[0];for(let i=1;i<n;i++)if(z[i]>TH)baseline.push(i);baseline.push(n);
 const ww=[];
 for(let s=0;s<baseline.length-1;s+=3){
  const end=Math.min(s+3,baseline.length-1),nodes=[baseline[s]],baseNodes=[0];let potential=false;
  for(let k=s+1;k<=end;k++){
   const l=baseline[k-1],r=baseline[k];let best=-1,m=-Infinity;
   for(let i=l+1;i<r;i++)if(Number.isFinite(z[i])&&z[i]-TH>=-U&&z[i]>m){best=i;m=z[i]}
   if(best>=0){nodes.push(best);potential=true}nodes.push(r);baseNodes.push(nodes.length-1);
   if(k<end&&z[r]-TH<=U)potential=true;
  }
  if(!potential&&!force)continue;
  const edges=nodes.map(()=>[]),arcs=[],baseIds=[];
  const baseSet=new Set(baseline.slice(s,end+1)),bp=new Map(baseline.slice(s+1,end+1).map((r,i)=>[baseline[s+i]+':'+r,i]));
  // Window graph at most seven nodes, count at most five interior candidates.
  for(let j=0;j<nodes.length-1;j++)for(let i=j+1;i<nodes.length&&i-j<=MAXARC;i++){
   const a=nodes[j],b=nodes[i],idx=bp.get(a+':'+b),base=idx!==undefined;
   if(!base){
    if(b-a>MAXSPAN)continue;let ib=0,st=0;
    for(let k=j+1;k<i;k++)if(baseSet.has(nodes[k])){ib++;if(z[nodes[k]]-TH>U)st++}
    if(ib>1||st>0)continue;
   }
   const e={id:arcs.length,j,i,a,b,base,energy:b===n?0:z[b]-TH,weight:.5*(+(a>0)+ +(b<n))};
   arcs.push(e);edges[j].push(e);if(base)baseIds[idx]=e.id;
  }
  if(baseIds.length!==end-s||baseIds.some(v=>v===undefined))throw Error('missing baseline arc');
  // Saturated path count: if no alternative there is no descriptor work in runtime.
  const counts=new Uint8Array(nodes.length);counts[0]=1;
  for(let j=0;j<nodes.length-1;j++)for(const e of edges[j])counts[e.i]=Math.min(2,counts[e.i]+counts[j]);
  let nontrivial=counts.at(-1)>1;if(!nontrivial&&!force)continue;
  for(const e of arcs)Object.assign(e,desc(z,text,e.a,e.b));
  ww.push({s,end,nodes,edges,arcs,baseIds,nontrivial});
 }
 return {baseline,windows:ww};
}
export function enumerate(W){
 const out=[];
 function dfs(j,p){if(j===W.nodes.length-1){out.push(p);return}for(const e of W.edges[j])dfs(e.i,[...p,e.id])}
 dfs(0,[]);if(out.length>32||!out.some(x=>x.join(',')===W.baseIds.join(',')))throw Error('local enumeration');
 return out;
}
function lex(a,b,A){for(let i=0;i<Math.min(a.length,b.length);i++){let d=A[a[i]].b-A[b[i]].b;if(d)return d}return a.length-b.length}
function value(e,theta,ml,mr){
 let sum=0;
 for(let i=0;i<8;i++){const l=e.left[i]-ml[i];if(l===0)continue;let r=0;for(let j=0;j<8;j++)r+=theta[i*8+j]*(e.right[j]-mr[j]);sum+=l*r}
 return e.energy+e.weight*.5*Math.tanh(2*sum)
}
export function decode(z,text,theta,ml,mr){
 if(theta.every(x=>x===0)){const b=[0];for(let i=1;i<z.length;i++)if(z[i]>TH)b.push(i);b.push(z.length);return b}
 const G=windows(z,text),cut=new Set(G.baseline);
 for(const W of G.windows){
  const {nodes,edges,arcs,baseIds}=W,score=arcs.map(e=>value(e,theta,ml,mr)),N=nodes.length;
  let v=new Float64Array(N).fill(-Infinity),p=new Array(N);v[0]=0;p[0]=[];
  for(let j=0;j<N-1;j++){if(!p[j])continue;for(const e of edges[j]){
   const nv=v[j]+score[e.id],path=[...p[j],e.id];if(nv>v[e.i]||nv===v[e.i]&&lex(path,p[e.i],arcs)<0){v[e.i]=nv;p[e.i]=path}
  }}
  let best=p[N-1];if(!best)throw Error('unreachable');
  const bv=baseIds.reduce((s,id)=>s+score[id],0);
  if(bv>=v[N-1])best=baseIds; // exact native ties
  for(const id of baseIds.slice(0,-1))cut.delete(arcs[id].b);
  for(const id of best.slice(0,-1))cut.add(arcs[id].b);
 }
 return [...cut].sort((a,b)=>a-b);
}
