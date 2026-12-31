import{syllableFeatures,legal}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import{createSpanScorer}from'./span-grammar.mjs';
export const H=1<<20,BASE=41,ADDED=24,N=65,EXTRACT_N=89;
const h=(v,ns,p=0)=>{let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)};
const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
const variants=[[1,1],[2,1],[1,2]];
function spanExtra(text,sy,i,scorer,mode){
 const loc=i>0&&i<sy.length?sy[i].start:0,geo=[],gram=[];
 for(let v=0;v<variants.length;v++){
  const [l,r]=variants[v],ns=120+v*8,found=i-l>=0&&i+r<=sy.length&&i>0;
  const a=found?text.slice(sy[i-l].start,loc):'',b=found?text.slice(loc,sy[i+r-1].end):'',L=a.length,R=b.length,ok=!!L&&!!R&&L+R<=20;
  let g=[0,0,0,0,0,0,0,0],m=g.slice();
  if(ok){
   g=[1,L,R,L*32+R,L+R,Math.abs(L-R)+1,Math.min(L,R)+1,Math.max(L,R)+1];
   if(mode==='grammar'||mode==='both'){
    const z=scorer.score(a,b),band=Math.max(-8,Math.min(8,Math.floor(z/.5)))+9,sign=z<-.5?1:z>.5?3:2,imb=L<R?0:L===R?1:2;
    m=[...g.slice(0,4),band,sign+4*(L+R),band+32*Math.min(10,L+R),band+32*imb];
   }
  }
  for(let j=0;j<8;j++){geo.push(h(g[j],ns+j));gram.push(h(m[j],ns+j))}
 }
 return{geo,gram}
}
export function* features(text,mode='both',scorer=null){
 const {sy,x,local}=syllableFeatures(text);
 if((mode==='grammar'||mode==='both')&&!scorer)scorer=createSpanScorer();
 const empty=Array.from({length:24},(_,j)=>h(0,120+j));
 for(let i=0;i<sy.length;i++){
  const r=sy[i],k=i*6,prev=i>0?x[k-6]:0,next=i+1<sy.length?x[k+6]:0;
  const extra=mode==='base'?null:spanExtra(text,sy,i,scorer,mode);
  for(let p=0;p<r.end-r.start;p++){
   const t=r.start+p;if(!t||!legal(text,t))continue;
   const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5],f=[h(p,0)];
   for(let j=0;j<6;j++)f.push(h(x[k+j],j+1,p));
   f.push(h(a,7),h(b,8),h(b,9,p),h(a+(shape<<13),10),h(b+(shape<<14),11),h(b+(u<<14),12),h(a+(u<<13),13),h(prev,14,p),h(next,15,p),h(a+(l<<13),16),h(a+(rr<<13),17),h(b+(l<<14),18),h(b+(rr<<14),19),h(b+(bl<<14),20));
   const L=[],R=[];let lv=0,rv=0;
   for(let j=1;j<=5;j++){lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;L.push(lv);R.push(rv);f.push(h(lv,21+(j-1)*2),h(rv,22+(j-1)*2))}
   for(let q=0;q<pairs.length;q++)f.push(h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q));
   if(mode==='both')f.push(...(p===0?extra.geo:empty),...(p===0?extra.gram:empty));
   else if(mode==='geometry')f.push(...(p===0?extra.geo:empty));
   else if(mode==='grammar')f.push(...(p===0?extra.gram:empty));
   const len=mode==='both'?EXTRACT_N:mode==='base'?BASE:N;if(f.length!==len)throw Error('feature count '+f.length);yield{t,f,junction:p===0}
  }
 }
}
