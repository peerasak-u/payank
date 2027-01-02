// Existing abstract shape slots 41–60, exactly; no literal character IDs.
import {syllableFeatures,legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const H=1<<20,mask=2047,normalizer=1/Math.sqrt(20);
const h=(v,ns,p=0)=>{let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)};
const cls=c=>!c?0:/^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:/^[ก-ฮ]$/u.test(c)?3:/^[เแโใไ]$/u.test(c)?4:/^[ะาๅำ]$/u.test(c)?5:/^[ัิีึืฺุู]$/u.test(c)?6:/^[่้๊๋]$/u.test(c)?7:8;
function gram(s,a,b){let x=0;for(let j=a;j<b;j++)x=(Math.imul(x,16777619)+cls(s[j]))>>>0;return x}
export function* shapeSlots(text,base=null){
 const {sy,x}=syllableFeatures(text);
 for(let i=0;i<sy.length;i++){
  const r=sy[i],k=i*6,shape=x[k+5];
  for(let p=0;p<r.end-r.start;p++){
   const t=r.start+p;if(!t||!legal(text,t)||(base&&(!Number.isFinite(base[t])||Math.abs(base[t]+.3)>.75)))continue;
   const f=[];
   for(let j=0;j<5;j++){f.push(h(gram(text,t-j-1,t),41+j),h(gram(text,t,t+j+1),46+j))}
   for(let j=1;j<=3;j++)f.push(h(gram(text,t-j,t+j),51+j));
   f.push(h(p,55),h(shape,56),h((x[(i-1)*6+5]||0)+Math.imul(shape,8191),57),h(shape+Math.imul(x[(i+1)*6+5]||0,8191),58),h((sy[i-1]?.text.length||0)+16*(sy[i+1]?.text.length||0),59),h((t===r.start?1:0)+2*(t===r.end-1?1:0),60),h(Math.min(10,t)+16*Math.min(10,text.length-t),61));
   if(f.length!==20)throw Error('shape length');yield{t,f};
  }
 }
}
export function applyShape(base,text,weights,scale){
 if(!scale||!weights)return base;
 let eligible=false;for(let t=1;t<base.length;t++)if(Number.isFinite(base[t])&&Math.abs(base[t]+.3)<=.75){eligible=true;break;}if(!eligible)return base;
 for(const {t,f}of shapeSlots(text,base)){
  let sum=0;for(const h of f)sum+=weights[h&mask];
  base[t]+=Math.max(-.75,Math.min(.75,sum*scale*normalizer));
 }
 return base;
}
