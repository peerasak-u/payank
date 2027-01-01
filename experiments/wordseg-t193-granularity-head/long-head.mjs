import fs from'node:fs';
import{tokenize}from'./runtime.mjs';
import{runs,syllableFeatures,legal}from'./base/syllable-features.mjs';
function h(v,ns,p=0){let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return k^(k>>>16)}
let head;
function getHead(){if(head)return head;const b=fs.readFileSync(new URL('./head.bin',import.meta.url)),scale=b.readDoubleLE(0),bias=b.readDoubleLE(8),w=new Int8Array(b.buffer,b.byteOffset+16,b.length-16);if(w.length!==4096&&w.length!==8192)throw Error('head width');return head={scale,bias,w,mask:w.length-1}}
export function tokenizeLong(text){
 const short=tokenize(text),{scale,bias,w,mask}=getHead(),boundaries=new Set();let j=0;for(const s of short){j+=s.length;boundaries.add(j)}
 const remove=new Set();
 for(const q of runs(text)){if(!q.thai)continue;const {sy,x,local}=syllableFeatures(q.text);
 for(let i=0;i<sy.length;i++){const r=sy[i],k=i*6,prev=i>0?x[k-6]:0,next=i+1<sy.length?x[k+6]:0;
 for(let p=0;p<r.end-r.start;p++){const t=r.start+p;if(!t||!legal(q.text,t)||!boundaries.has(q.start+t))continue;
 const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5];let z=w[h(p,0)&mask];for(let j=0;j<6;j++)z+=w[h(x[k+j],j+1,p)&mask];
 z+=w[h(a,7)&mask]+w[h(b,8)&mask]+w[h(b,9,p)&mask]+w[h(a+(shape<<13),10)&mask]+w[h(b+(shape<<14),11)&mask]+w[h(b+(u<<14),12)&mask]+w[h(a+(u<<13),13)&mask]+w[h(prev,14,p)&mask]+w[h(next,15,p)&mask]+w[h(a+(l<<13),16)&mask]+w[h(a+(rr<<13),17)&mask]+w[h(b+(l<<14),18)&mask]+w[h(b+(rr<<14),19)&mask]+w[h(b+(bl<<14),20)&mask];
 let lv=0,rv=0;for(let j=1;j<=5;j++){lv=(Math.imul(lv,16777619)+(q.text.charCodeAt(t-j)||0))>>>0;rv=(Math.imul(rv,16777619)+(q.text.charCodeAt(t+j-1)||0))>>>0;z+=w[h(lv,21+(j-1)*2)&mask]+w[h(rv,22+(j-1)*2)&mask]}
 if(z*scale+bias<0)remove.add(q.start+t);
 }}}
 const out=[];j=0;for(const s of short){if(remove.has(j)&&out.length)out[out.length-1]+=s;else out.push(s);j+=s.length}return out;
}
