import {syllableFeatures,legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {hash} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
export const H=1<<20,N=81;
let trace=[];const h=(v,ns,p=0)=>{let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;const full=(k^(k>>>16))>>>0;trace.push([v>>>0,ns,p,full]);return full&(H-1)};
const cls=c=>!c?0:/^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:/^[ก-ฮ]$/u.test(c)?3:/^[เแโใไ]$/u.test(c)?4:/^[ะาๅำ]$/u.test(c)?5:/^[ัิีึืฺุู]$/u.test(c)?6:/^[่้๊๋]$/u.test(c)?7:8;
const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
function gram(s,a,b,shape){let x=0;for(let j=a;j<b;j++)x=(Math.imul(x,16777619)+(shape?cls(s[j]):s.charCodeAt(j)||0))>>>0;return x}
export function* features(text){
 const {sy,x,local}=syllableFeatures(text);
 for(let i=0;i<sy.length;i++){
  const r=sy[i],k=i*6,prev=i>0?x[k-6]:0,next=i+1<sy.length?x[k+6]:0;
  for(let p=0;p<r.end-r.start;p++){
   const t=r.start+p;if(!t||!legal(text,t))continue;
   trace=[];const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5],f=[h(p,0)];
   for(let j=0;j<6;j++)f.push(h(x[k+j],j+1,p));
   f.push(h(a,7),h(b,8),h(b,9,p),h(a+(shape<<13),10),h(b+(shape<<14),11),h(b+(u<<14),12),h(a+(u<<13),13),h(prev,14,p),h(next,15,p),h(a+(l<<13),16),h(a+(rr<<13),17),h(b+(l<<14),18),h(b+(rr<<14),19),h(b+(bl<<14),20));
   const L=[],R=[];let lv=0,rv=0;
   for(let j=1;j<=5;j++){lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;L.push(lv);R.push(rv);f.push(h(lv,21+(j-1)*2),h(rv,22+(j-1)*2))}
   for(let q=0;q<pairs.length;q++)f.push(h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q));
   if(f.length!==41)throw Error('base feature count');
   // New shape/context groups have no whole local target spelling.
   for(let j=0;j<5;j++){f.push(h(gram(text,t-j-1,t,true),41+j),h(gram(text,t,t+j+1,true),46+j))}
   for(let j=1;j<=3;j++)f.push(h(gram(text,t-j,t+j,true),51+j));
   f.push(h(p,55),h(shape,56),h((x[(i-1)*6+5]||0)+Math.imul(shape,8191),57),h(shape+Math.imul(x[(i+1)*6+5]||0,8191),58),h((sy[i-1]?.text.length||0)+16*(sy[i+1]?.text.length||0),59),h((t===r.start?1:0)+2*(t===r.end-1?1:0),60),h(Math.min(10,t)+16*Math.min(10,text.length-t),61));
   for(let j=0;j<5;j++){f.push(h(gram(text,t-3-j-3,t-3-j,false),70+j),h(gram(text,t+3+j,t+6+j,false),75+j))}
   for(let j=2;j<=4;j++)f.push(h(hash(sy[i-j]?.text||'#'),80+j),h(hash(sy[i+j]?.text||'#'),84+j));
   f.push(h(gram(text,t-7,t-3,false)+Math.imul(gram(text,t+3,t+7,false),8191),89),h(gram(text,t-5,t-3,false)+Math.imul(gram(text,t+3,t+5,false),8191),90),h(gram(text,t-8,t-4,false)+Math.imul(shape,8191),91),h(gram(text,t+4,t+8,false)+Math.imul(shape,8191),92));
   if(f.length!==N)throw Error('feature count '+f.length);yield{t,f,trace};
  }
 }
}
