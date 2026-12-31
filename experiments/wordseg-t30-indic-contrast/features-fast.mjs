import {syllableFeatures,legal} from '../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import {nativeIndicFeatures,prepareNativeIndic} from './native-indic-fast.mjs';
export const H=1<<20,N=81;
const h=(v,ns,p=0)=>{let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)};
const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
export function* features(text,withIndic=true){
 const {sy,x,local}=syllableFeatures(text),nc=withIndic?prepareNativeIndic(text,sy):null;
 for(let i=0;i<sy.length;i++){
  const r=sy[i],k=i*6,prev=i>0?x[k-6]:0,next=i+1<sy.length?x[k+6]:0;
  for(let p=0;p<r.end-r.start;p++){
   const t=r.start+p;if(!t||!legal(text,t))continue;
   const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5],f=[h(p,0)];
   for(let j=0;j<6;j++)f.push(h(x[k+j],j+1,p));
   f.push(h(a,7),h(b,8),h(b,9,p),h(a+(shape<<13),10),h(b+(shape<<14),11),h(b+(u<<14),12),h(a+(u<<13),13),h(prev,14,p),h(next,15,p),h(a+(l<<13),16),h(a+(rr<<13),17),h(b+(l<<14),18),h(b+(rr<<14),19),h(b+(bl<<14),20));
   const L=[],R=[];let lv=0,rv=0;
   for(let j=1;j<=5;j++){lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;L.push(lv);R.push(rv);f.push(h(lv,21+(j-1)*2),h(rv,22+(j-1)*2))}
   for(let q=0;q<pairs.length;q++)f.push(h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q));
   if(f.length!==41)throw Error('base feature count');
   if(withIndic){const q=nativeIndicFeatures(text,t,sy,i,nc);for(let j=0;j<q.length;j++)f.push(h(q[j],110+j));}
   if(f.length!==(withIndic?N:41))throw Error('feature count '+f.length);yield{t,f};
  }
 }
}
