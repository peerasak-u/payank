import {segment} from './payank/dist/index.js';import {hash,legal,runs} from './features.mjs';export{legal,runs};
export const F=6,O=12,N=32769,LH=8193;
const h=s=>(hash(s)&32767)+1,lh=s=>(hash(s)&8191)+1,lh2=s=>(hash(s)&16383)+1;
function shape(s){let t='';for(const c of s){const x=c.charCodeAt(0);t+=x>=0xe01&&x<=0xe2e?'C':x>=0xe40&&x<=0xe44?'L':x>=0xe48&&x<=0xe4c?'M':x>=0xe30&&x<=0xe39?'V':c}return t}
export function syllableFeatures(s){const sy=[],originalEnds=[];for(const x of segment(s,{lexicon:false,context:false})){originalEnds.push(x.end);for(let p=x.start;p<x.end;p+=O){const end=Math.min(x.end,p+O);sy.push({start:p,end,text:s.slice(p,end)})}}
 const n=sy.length,x=new Uint16Array(n*F),local=new Uint16Array(n*O*2);
 for(let i=0;i<n;i++){const a=sy[i],w=a.text,l=sy[i-1]?.text??'#',r=sy[i+1]?.text??'#',k=i*F;x[k]=h('C'+w);x[k+1]=h('L'+l);x[k+2]=h('R'+r);x[k+3]=h('BL'+l+'|'+w);x[k+4]=h('BR'+w+'|'+r);x[k+5]=h('S'+shape(w)+'|'+w.length);
  for(let j=0;j<a.end-a.start;j++){const p=a.start+j;local[(i*O+j)*2]=lh('P'+j+':'+s.slice(Math.max(0,p-2),Math.min(s.length,p+3)));local[(i*O+j)*2+1]=lh2('R'+s.slice(Math.max(0,p-1),Math.min(s.length,p+2)))}
 }return{sy,x,local,originalEnds}
}
export function windows(n){const M=96,S=64;if(n<=M)return [{start:0,end:n,lo:0,hi:n,pad:Math.ceil(n/16)*16}];const out=[];for(let lo=0;lo<n;lo+=S){let hi=Math.min(n,lo+S),start=Math.max(0,lo-16),end=Math.min(n,hi+16);out.push({start,end,lo,hi,pad:Math.ceil((end-start)/16)*16})}return out}
