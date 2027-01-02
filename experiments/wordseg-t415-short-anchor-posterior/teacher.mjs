import fs from 'node:fs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const H=1<<18,seg=new Intl.Segmenter('th',{granularity:'grapheme'});
export function salt(v,ns){let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)}
export function load(name){const b=fs.readFileSync(name+'.bin'),c=JSON.parse(fs.readFileSync(name+'.json'));if(b.length!==4+H||c.bits!==18||c.bias.length!==4)throw Error('teacher shape');const lev=new Int8Array(b.buffer,b.byteOffset,4),w=Array.from({length:4},()=>new Int8Array(H));for(let j=0;j<4;j++)for(let k=0;k<H;k++)w[j][k]=lev[(b[4+j*(H/4)+(k>>>2)]>>((k&3)*2))&3];return {w,c}}
export function potential(m,f){let h=m.w.map((w,j)=>{let n=0;for(const k of f)n+=w[k];return n*m.c.scale+m.c.bias[j]});return m.c.mode==='joint'?h:[h[0]+h[2],h[0]+h[3],h[1]+h[2],h[1]+h[3]]}
function add(a,b){if(a===-Infinity)return b;if(b===-Infinity)return a;return Math.max(a,b)+Math.log1p(Math.exp(-Math.abs(a-b)))}
export function forward(v){const n=v.length,A=Array.from({length:n+1},()=>[-Infinity,-Infinity]),B=Array.from({length:n+1},()=>[-Infinity,-Infinity]);A[0][1]=B[n][1]=0;
 for(let i=0;i<n;i++)for(let a=0;a<2;a++)for(let b=0;b<2;b++)A[i+1][b]=add(A[i+1][b],A[i][a]+v[i][2*a+b]);
 for(let i=n-1;i>=0;i--)for(let a=0;a<2;a++)for(let b=0;b<2;b++)B[i][a]=add(B[i][a],v[i][2*a+b]+B[i+1][b]);
 const Z=A[n][1],out=[];for(let i=1;i<n;i++){const log0=A[i][0]+B[i][0]-Z,log1=A[i][1]+B[i][1]-Z;
  // Verify both adjacent factor sums agree with the shared gap marginal.
  const right=add(A[i-1][0]+v[i-1][1]+B[i][1],A[i-1][1]+v[i-1][3]+B[i][1])-Z;
  const left=add(A[i][1]+v[i][2]+B[i+1][0],A[i][1]+v[i][3]+B[i+1][1])-Z;
  if(Math.abs(Math.exp(left)-Math.exp(right))>1e-10||Math.abs(Math.exp(log1)-Math.exp(right))>1e-10)throw Error('adjacent disagreement');out.push(log1-log0);}
 return {Z,logits:out}
}
export function units(text){const legal=[],safe=new Set([...seg.segment(text)].map(x=>x.index));for(const {t,f}of features(text))if(safe.has(t)&&!/[เแโใไ]/u.test(text[t-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(text[t]))legal.push({t,f:f.slice(0,31)});
 const d=[null,...legal.map(x=>x.f),null],u=[];for(let i=0;i<d.length-1;i++)u.push([...(d[i]?d[i].map(v=>salt(v,0x4131)):[salt(0x4133,0x4131)]),...(d[i+1]?d[i+1].map(v=>salt(v,0x4132)):[salt(0x4134,0x4132)])]);
 return {legal,u}
}
export function boundary(m,text){const {legal,u}=units(text),r=forward(u.map(f=>potential(m,f))),scores=new Float64Array(text.length).fill(-Infinity);for(let i=0;i<legal.length;i++)scores[legal[i].t]=r.logits[i];return scores}
