import fs from 'node:fs';
import {featureMatrix,windows,runs,legal,FEATURES} from './features.mjs';
import {other,post} from './rules.mjs';
import {convW} from './kernels.mjs';
export {runs,legal,other,post};
function tensor(bytes,t){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),a=new Float32Array(t.n);for(let i=0;i<a.length;i++)a[i]=t.type==='f32'?v.getFloat32(t.offset+i*4,true):v.getInt8(t.offset+i)*t.scale;return a}
function embed(table,id,d,out,k){const off=id*d;for(let i=0;i<d;i++)out[k+i]=table[off+i]}
function linear(x,n,ci,co,w,b,activation=true){const out=new Float32Array(n*co);convW(x,n,ci,co,1,w,b,out,co,0,1,false);return out}
function depthwise(x,n,C,K,d,w,b){const out=new Float32Array(n*C);const pad=(K-1)>>1;for(let t=0;t<n;t++){let lo=Math.max(0,pad-Math.floor(t/d)),hi=Math.min(K-1,pad+Math.floor((n-1-t)/d));for(let c=0;c<C;c++){let z=b[c],u=(t+(lo-pad)*d)*C+c,v=c*K+lo;for(let k=lo;k<=hi;k++,u+=d*C,v++)z+=x[u]*w[v];out[t*C+c]=Math.max(0,z)}}return out}
export function createShared(cfg,bytes){const C=cfg.dim,L=cfg.lengthClasses,w=Object.fromEntries(Object.entries(cfg.tensors).map(([k,v])=>[k,tensor(bytes,v)]));
 function fromFeatures(x,n){
  const e=new Float32Array(n*80);for(let j=0;j<n;j++){const at=j*FEATURES,o=j*80;embed(w['char.weight'],x[at],24,e,o);embed(w['ngram.weight'],x[at+1],16,e,o+24);embed(w['ngram.weight'],x[at+2],16,e,o+40);embed(w['syllable.weight'],x[at+3],16,e,o+56);embed(w['pos.weight'],x[at+4],4,e,o+72);embed(w['pos.weight'],x[at+5],4,e,o+76)}
  const v=linear(e,n,80,C,w['stem.weight'],w['stem.bias']);let h=v;
  for(let l=0;l<cfg.dilations.length;l++){const y=depthwise(h,n,C,cfg.kernel,cfg.dilations[l],w['dw.'+l+'.weight'],w['dw.'+l+'.bias']),p=linear(y,n,C,C,w['pw.'+l+'.weight'],w['pw.'+l+'.bias']);for(let i=0;i<p.length;i++)p[i]=Math.fround(h[i]+.5*p[i]);h=p}
  const z=new Float32Array(n*C*2);for(let i=0;i<n;i++){z.set(v.subarray(i*C,(i+1)*C),i*C*2);z.set(h.subarray(i*C,(i+1)*C),i*C*2+C)}
  const u=linear(z,n,C*2,48,w['proj.weight'],w['proj.bias']),boundary=new Float32Array(n),length=new Float32Array(n*L);
  for(let j=0;j<n;j++){let b=w['out.bias'][0];for(let k=0;k<48;k++)b+=w['out.weight'][k]*u[j*48+k];boundary[j]=b;let max=-Infinity;for(let o=0;o<L;o++){let z=w['length.bias'][o];for(let k=0;k<48;k++)z+=w['length.weight'][o*48+k]*u[j*48+k];length[j*L+o]=z;max=Math.max(max,z)}let sum=0;for(let o=0;o<L;o++)sum+=Math.exp(length[j*L+o]-max);const ln=max+Math.log(sum);for(let o=0;o<L;o++)length[j*L+o]-=ln}
  return {boundary,length}
 }
 function logits(s){let n=s.length,boundary=new Float32Array(n),length=new Float32Array(n*L),f=featureMatrix(s,true);for(const w of windows(n)){const x=new Uint16Array(w.pad*FEATURES);x.set(f.subarray(w.start*FEATURES,w.end*FEATURES));const q=fromFeatures(x,w.pad),a=w.lo-w.start,b=w.hi-w.start;boundary.set(q.boundary.subarray(a,b),w.lo);length.set(q.length.subarray(a*L,b*L),w.lo*L)}return{boundary,length}}
 return {logits,fromFeatures,L}
}
export function candidates(s,z,lex=null,prior=null){const n=s.length,c=[0];for(let i=1;i<n;i++)if(legal(s,i))c.push(i);c.push(n);const edges=Array.from({length:c.length},()=>[]);for(let j=1;j<c.length;j++)for(let i=j-1;i>=0;i--){const len=c[j]-c[i];if(len>32&&i<j-1)break;edges[j].push({i,bound:j===c.length-1?0:z.boundary[c[j]],lenScore:z.length[c[i]*25+Math.min(25,len)-1],lex:lex?lex(s,c[i],c[j]):0,prior:prior?prior(s,c[i],c[j]):0,word:s.slice(c[i],c[j])})}return{c,edges}}
export function decode(graph,threshold,spanWeight,lexWeight,priorWeight=0){const {c,edges}=graph,n=c.length,dp=new Float64Array(n).fill(-Infinity),back=new Int32Array(n).fill(-1);dp[0]=0;for(let j=1;j<n;j++)for(const e of edges[j]){const z=dp[e.i]+e.bound-(j===n-1?0:threshold)+spanWeight*e.lenScore+lexWeight*e.lex+priorWeight*e.prior;if(z>dp[j]){dp[j]=z;back[j]=e.i}}const a=[];for(let j=n-1;j>0;){let i=back[j];if(i<0)throw Error('disconnected');a.push([c[i],c[j]]);j=i}return a.reverse()}
// Fused graph construction and Viterbi; same candidates, edge arithmetic and tie order as calibration.
export function decodeText(s,z,threshold,spanWeight,lexWeight,priorWeight=0,lex=null,prior=null){const n=s.length,c=[0];for(let i=1;i<n;i++)if(legal(s,i))c.push(i);c.push(n);const m=c.length,dp=new Float64Array(m).fill(-Infinity),back=new Int32Array(m).fill(-1);dp[0]=0;for(let j=1;j<m;j++){const bound=j===m-1?0:z.boundary[c[j]],th=j===m-1?0:threshold;for(let i=j-1;i>=0;i--){const len=c[j]-c[i];if(len>32&&i<j-1)break;const a=dp[i]+bound-th+spanWeight*z.length[c[i]*25+Math.min(25,len)-1]+lexWeight*(lex?lex(s,c[i],c[j]):0)+priorWeight*(prior?prior(s,c[i],c[j]):0);if(a>dp[j]){dp[j]=a;back[j]=i}}}const out=[];for(let j=m-1;j>0;){let i=back[j];if(i<0)throw Error('disconnected');out.push([c[i],c[j]]);j=i}return out.reverse()}
