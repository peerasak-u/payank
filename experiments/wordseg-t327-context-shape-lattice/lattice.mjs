// Legal-boundary lattice, abstract orthographic arc features and additive learned span utility.
// No word lists, literal character identities, lexical hashes or externally trained models.
const threshold=-.3,U=1.2,maxArc=4,maxSpan=24;
const clip=(x,min,max)=>Math.max(min,Math.min(max,x));
const cons=c=>/[ก-ฮ]/u.test(c),pre=c=>/[เแโใไ]/u.test(c),vowel=c=>/[ะาำๅัิีึืุู็]/u.test(c),tone=c=>/[่้๊๋]/u.test(c),silent=c=>/[์ฺ๎]/u.test(c);
const coda=c=>/[กขคฆงจชซฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสฬญ]/u.test(c);
const lengthBuckets=[2,4,6,9,12];
const sigmoid=x=>1/(1+Math.exp(-clip(x,-30,30)));
function classf(t){let C=0,P=0,V=0,T=0,N=0,run=0,R=0;for(const c of t){if(cons(c)){C++;R=Math.max(R,++run)}else run=0;P+=pre(c);V+=vowel(c);T+=tone(c);N+=silent(c)}
 return [C,P,V,T,N,R];
}
export function build(z,text){
 const n=z.length,baseline=[0];for(let i=1;i<n;i++)if(z[i]>threshold)baseline.push(i);baseline.push(n);
 const nodes=[0];for(let k=1;k<baseline.length;k++){const l=baseline[k-1],r=baseline[k];let best=-1,m=-Infinity;
  for(let i=l+1;i<r;i++)if(Number.isFinite(z[i])&&z[i]-threshold>=-U&&z[i]>m){best=i;m=z[i];}
  if(best!==-1)nodes.push(best);nodes.push(r);
 }
 const baseSet=new Set(baseline),edges=nodes.map(()=>[]),baselineArcs=new Set(baseline.slice(1).map((r,i)=>baseline[i]+':'+r));
 // Prefix accumulators bound cost per candidate.
 const positive=new Float32Array(n+1),nlegal=new Uint32Array(n+1),nbase=new Uint32Array(n+1),nstrong=new Uint32Array(n+1);
 for(let i=0;i<n;i++){const v=i===0?0:z[i]-threshold,b=Number.isFinite(v)&&i!==0;
  positive[i+1]=positive[i]+(b?Math.max(0,v):0);nlegal[i+1]=nlegal[i]+(+b);nbase[i+1]=nbase[i]+ +(i!==0&&baseSet.has(i));nstrong[i+1]=nstrong[i]+ +(i!==0&&baseSet.has(i)&&v>U);
 }
 function edge(a,b,j,i){
  const len=b-a,base=baselineArcs.has(a+':'+b),insideBase=nbase[b]-nbase[a+1],insideStrong=nstrong[b]-nstrong[a+1];
  if(!base&&(len>maxSpan||insideBase>1||insideStrong>0))return;
  let max=-4;for(let k=a+1;k<b;k++)if(Number.isFinite(z[k]))max=Math.max(max,clip(z[k]-threshold,-4,4));
  const s=a===0?4:clip(z[a]-threshold,-4,4),e=b===n?4:clip(z[b]-threshold,-4,4),textSpan=text.slice(a,b),length=Math.min(len,24);
  const [C,P,V,T,N,R]=classf(textSpan),norm=v=>Math.min(v,12)/12;
  let bucket=lengthBuckets.findIndex(k=>len<=k);if(bucket<0)bucket=5;
  const features=[
   Math.log1p(length)/Math.log(25),...Array.from({length:6},(_,k)=>+(k===bucket)),
   norm(C),norm(P),norm(V),norm(T),norm(N),norm(R),norm(P+V),
   +cons(textSpan[0]),+pre(textSpan[0]),+vowel(textSpan.at(-1)),+coda(textSpan.at(-1)),+silent(textSpan.at(-1)),
   s/4,e/4,Math.min(s,e)/4,Math.max(s,e)/4,max/4,
   Math.min(10,positive[b]-positive[a+1])/10,norm(nlegal[b]-nlegal[a+1]),insideBase,
   +!baseSet.has(a)+ +!baseSet.has(b),+base,+(!a||b===n),
  ];
  return {a,b,j,i,base,features};
 }
 for(let j=0;j<nodes.length-1;j++)for(let i=j+1;i<nodes.length&&i-j<=maxArc;i++){
  const a=nodes[j],b=nodes[i],v=edge(a,b,j,i);if(v)edges[j].push(v);
 }
 for(let k=1;k<baseline.length;k++){const a=baseline[k-1],b=baseline[k],j=nodes.indexOf(a);if(!edges[j].some(e=>e.b===b))throw Error('baseline arc missing');}
 return {nodes,edges,baseline};
}
export function decode(z,text,weights,bias,context=null){
 const {nodes,edges,baseline}=build(z,text),n=nodes.length,dp=new Float64Array(n).fill(-Infinity),prev=new Int32Array(n).fill(-1),tie=new Int32Array(n);dp[0]=0;let arcCount=0;
 for(let j=0;j<n-1;j++){if(!Number.isFinite(dp[j]))continue;for(const a of edges[j]){
   arcCount++;const value=dp[j]+sigmoid(bias+(context?addContext(a,z,context):a.features).reduce((s,x,k)=>s+x*weights[k],0))-.45,t=tie[j]+ +a.base;
   if(value>dp[a.i]+1e-12||(Math.abs(value-dp[a.i])<=1e-12&&t>tie[a.i])){dp[a.i]=value;prev[a.i]=j;tie[a.i]=t}
 }}
 const cut=[];for(let i=n-1;i>0;){if(prev[i]<0)throw Error('unreachable');cut.push(nodes[i]);i=prev[i];}
 cut.push(0);cut.reverse();
 return {cut,baseline,arcCount};
}
export const DIM=30;
// Fixed compact CNN margin summaries over candidate arc. Missing endpoints use
// existing sparse signed margin; count remaining support explicitly.
export function addContext(edge,z,context){
 const {a,b}=edge,n=z.length;
 const missingA=a!==0&&!Number.isFinite(context[a]),missingB=b!==n&&!Number.isFinite(context[b]);
 const L=a===0?4:clip(missingA?z[a]-threshold:context[a],-4,4),R=b===n?4:clip(missingB?z[b]-threshold:context[b],-4,4);
 let sum=0,pos=0,max=-4,count=0,legal=0;
 for(let k=a+1;k<b;k++){if(!Number.isFinite(z[k]))continue;legal++;if(!Number.isFinite(context[k]))continue;const c=clip(context[k],-4,4);sum+=c;pos+=Math.max(0,c);max=Math.max(max,c);count++;}
 return [...edge.features,L/4,R/4,Math.min(L,R)/4,max/4,count?sum/(4*count):0,Math.min(10,pos)/10,legal?count/legal:1,(+missingA+ +missingB)/2];
}
export const CONTEXT_DIM=DIM+8;
