import{syllableFeatures}from'../package/base/syllable-features.mjs';import{hash}from'../package/base/features.mjs';
export const H=131072,SHAPE=20,N=40;
const h=(v,k)=>{let x=(v^Math.imul(k,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x7feb352d)>>>0;x=Math.imul(x^(x>>>15),0x846ca68b)>>>0;return(x^(x>>>16))&(H-1)};
const cls=c=>!c?0:/^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:/^[ก-ฮ]$/u.test(c)?3:/^[เแโใไ]$/u.test(c)?4:/^[ะาๅำ]$/u.test(c)?5:/^[ัิีึืฺุู]$/u.test(c)?6:/^[่้๊๋]$/u.test(c)?7:8;
function gram(s,a,b,shape){let x=0;for(let j=a;j<b;j++)x=(Math.imul(x,16777619)+(shape?cls(s[j]):s.charCodeAt(j)||0))>>>0;return x}
export function extract(s){
 const {sy,x}=syllableFeatures(s),out=new Map;
 for(let k=0;k<sy.length;k++)for(let t=sy[k].start;t<sy[k].end;t++){
  if(!t)continue;
  const p=t-sy[k].start,shape=x[k*6+5],a=[];
  for(let j=0;j<5;j++){a.push(h(gram(s,t-j-1,t,true),1+j));a.push(h(gram(s,t,t+j+1,true),6+j))}
  for(let j=1;j<=3;j++)a.push(h(gram(s,t-j,t+j,true),11+j));
  a.push(h(p,15),h(shape,16),h((x[(k-1)*6+5]||0)+Math.imul(shape,8191),17),h(shape+Math.imul(x[(k+1)*6+5]||0,8191),18),h((sy[k-1]?.text.length||0)+16*(sy[k+1]?.text.length||0),19),h((t===sy[k].start?1:0)+2*(t===sy[k].end-1?1:0),20),h(Math.min(10,t)+16*Math.min(10,s.length-t),21));
  // Long-context token identity only outside the local center; no whole target spelling.
  for(let j=0;j<5;j++){a.push(h(gram(s,t-3-j-3,t-3-j,false),30+j));a.push(h(gram(s,t+3+j,t+6+j,false),35+j))}
  for(let j=2;j<=4;j++){a.push(h(hash(sy[k-j]?.text||'#'),40+j));a.push(h(hash(sy[k+j]?.text||'#'),44+j))}
  a.push(h(gram(s,t-7,t-3,false)+Math.imul(gram(s,t+3,t+7,false),8191),49),h(gram(s,t-5,t-3,false)+Math.imul(gram(s,t+3,t+5,false),8191),50),h(gram(s,t-8,t-4,false)+Math.imul(shape,8191),51),h(gram(s,t+4,t+8,false)+Math.imul(shape,8191),52));
  if(a.length!==N)throw Error('feature count '+a.length);out.set(t,a)
 }return out
}
