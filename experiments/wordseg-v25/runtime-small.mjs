import {featureMatrix,windows,FEATURES} from './features.mjs';
function tensor(bytes,t){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),a=new Float32Array(t.n);for(let i=0;i<a.length;i++)a[i]=t.type==='f32'?v.getFloat32(t.offset+i*4,true):v.getInt8(t.offset+i)*t.scale;return a}
function conv(x,n,ci,co,k,w,b,d=1){const y=new Float32Array(n*co),pad=(k-1)>>1;for(let t=0;t<n;t++)for(let o=0;o<co;o++){let z=b[o];for(let c=0;c<ci;c++)for(let i=0;i<k;i++){const j=t+(i-pad)*d;if(j>=0&&j<n)z+=x[j*ci+c]*w[(o*ci+c)*k+i]}y[t*co+o]=Math.max(0,z)}return y}
function emb(t,id,n,out,off){for(let i=0;i<n;i++)out[off+i]=t[id*n+i]}
const reduce=x=>x>0?(x-1)%1024+1:0;
export function createSmall(cfg,bytes){if(bytes.length!==cfg.bytes)throw Error('bad byte size');const w=Object.fromEntries(Object.entries(cfg.tensors).map(([k,t])=>[k,tensor(bytes,t)]));
 function logitsFromFeatures(x,n){const e=new Float32Array(n*44);for(let i=0;i<n;i++){const o=i*44,a=i*FEATURES;emb(w['char.weight'],x[a],12,e,o);emb(w['ngram.weight'],reduce(x[a+1]),8,e,o+12);emb(w['ngram.weight'],reduce(x[a+2]),8,e,o+20);emb(w['syllable.weight'],reduce(x[a+3]),8,e,o+28);emb(w['pos.weight'],x[a+4],4,e,o+36);emb(w['pos.weight'],x[a+5],4,e,o+40)}
 const a=conv(e,n,44,16,3,w['conv3.weight'],w['conv3.bias']),b=conv(e,n,44,16,5,w['conv5.weight'],w['conv5.bias']),v=new Float32Array(n*32);for(let i=0;i<n;i++){v.set(a.subarray(i*16,i*16+16),i*32);v.set(b.subarray(i*16,i*16+16),i*32+16)}
 let h=v;for(let l=0;l<4;l++){const z=conv(h,n,32,32,3,w['blocks.'+l+'.weight'],w['blocks.'+l+'.bias'],2**l);for(let i=0;i<z.length;i++)z[i]=Math.fround(h[i]+.5*z[i]);h=z}
 const out=new Float32Array(n),p=w['proj.weight'],q=w['proj.bias'],o=w['out.weight'];for(let j=0;j<n;j++){let z=w['out.bias'][0];for(let k=0;k<24;k++){let u=q[k];for(let i=0;i<32;i++)u+=p[k*64+i]*v[j*32+i];for(let i=0;i<32;i++)u+=p[k*64+32+i]*h[j*32+i];z+=o[k]*Math.max(0,u)}out[j]=z}return out
 }
 function logits(s){const n=s.length,out=new Float32Array(n);if(!n)return out;const f=featureMatrix(s,true);for(const w of windows(n)){const x=new Uint16Array(w.pad*FEATURES);x.set(f.subarray(w.start*FEATURES,w.end*FEATURES));out.set(logitsFromFeatures(x,w.pad).subarray(w.lo-w.start,w.hi-w.start),w.lo)}return out}
 return {logits,logitsFromFeatures}
}
