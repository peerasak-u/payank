/* Pure JS inference for the trained tiny bidirectional Conv-BiLSTM.
 * Int8 per-tensor quantized weights dequantized to Float32 on load.
 * No PyTorch, ONNX, Intl.Segmenter, network or external word dictionary.
 */
import {featureMatrix,windows,runs,legal,tokenizeOther,FEATURES} from './features.mjs';
function decodeTensor(bytes,t){
 const out=new Float32Array(t.n),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(t.type==='f32')for(let i=0;i<t.n;i++)out[i]=view.getFloat32(t.offset+i*4,true);
 else if(t.type==='i8')for(let i=0;i<t.n;i++)out[i]=view.getInt8(t.offset+i)*t.scale;
 else throw Error('unknown tensor type');
 return out;
}
const sigmoid=x=>1/(1+Math.exp(-x));
function transposeConv(w,cout,cin,K){
 const t=new Float32Array(w.length);
 for(let o=0;o<cout;o++)for(let k=0;k<K;k++)for(let c=0;c<cin;c++)t[(o*K+k)*cin+c]=w[(o*cin+c)*K+k];return t
}
function conv(input,n,cin,cout,K,weight,bias,out,outDim,shift){
 const pad=(K-1)>>1;
 for(let t=0;t<n;t++){
  for(let o=0;o<cout;o++){let v=bias[o],row=o*K*cin;
   for(let k=0;k<K;k++){let j=t+k-pad;if(j<0||j>=n)continue;let a=j*cin,b=row+k*cin;for(let c=0;c<cin;c++)v+=input[a+c]*weight[b+c]}
   out[t*outDim+shift+o]=Math.max(0,v)
  }
 }
}
function lstm(input,n,Wih,Whh,bih,bhh,reverse,out,shift){
 const D=64,H=32,G=4*H,h=new Float32Array(H),c=new Float32Array(H),g=new Float32Array(G);
 for(let j=0;j<n;j++){const t=reverse?n-1-j:j,at=t*D;
  for(let i=0;i<G;i++){let x=bih[i]+bhh[i],r=i*D,q=i*H;for(let k=0;k<D;k++)x+=Wih[r+k]*input[at+k];for(let k=0;k<H;k++)x+=Whh[q+k]*h[k];g[i]=x}
  for(let k=0;k<H;k++){const i=sigmoid(g[k]),f=sigmoid(g[H+k]),v=Math.tanh(g[2*H+k]),o=sigmoid(g[3*H+k]);c[k]=f*c[k]+i*v;h[k]=o*Math.tanh(c[k]);out[t*64+shift+k]=h[k]}
 }
}
function embed(table,id,d,out,k){const off=id*d;for(let i=0;i<d;i++)out[k+i]=table[off+i]}
export function createModel(cfg,bytes){
 if(bytes.byteLength!==cfg.bytes)throw Error('incorrect binary length');
 const w=Object.fromEntries(Object.entries(cfg.tensors).map(([k,v])=>[k,decodeTensor(bytes,v)]));
 const conv3=transposeConv(w['conv3.weight'],32,68,3),conv5=transposeConv(w['conv5.weight'],32,68,5);
 function logitsFromFeatures(x,n){
  const e=new Float32Array(n*68);
  for(let j=0;j<n;j++){const at=j*FEATURES,o=j*68;embed(w['char.weight'],x[at],24,e,o);embed(w['ngram.weight'],x[at+1],12,e,o+24);embed(w['ngram.weight'],x[at+2],12,e,o+36);
   if(cfg.useSyllable){embed(w['syllable.weight'],x[at+3],12,e,o+48);embed(w['pos.weight'],x[at+4],4,e,o+60);embed(w['pos.weight'],x[at+5],4,e,o+64)}
  }
  const v=new Float32Array(n*64);
  conv(e,n,68,32,3,conv3,w['conv3.bias'],v,64,0);conv(e,n,68,32,5,conv5,w['conv5.bias'],v,64,32);
  const h=new Float32Array(n*64);
  lstm(v,n,w['lstm.weight_ih_l0'],w['lstm.weight_hh_l0'],w['lstm.bias_ih_l0'],w['lstm.bias_hh_l0'],false,h,0);
  lstm(v,n,w['lstm.weight_ih_l0_reverse'],w['lstm.weight_hh_l0_reverse'],w['lstm.bias_ih_l0_reverse'],w['lstm.bias_hh_l0_reverse'],true,h,32);
  const out=new Float32Array(n),pr=w['proj.weight'],bias=w['proj.bias'],ow=w['out.weight'],ob=w['out.bias'][0];
  for(let t=0;t<n;t++){let z=ob,at=t*64;for(let o=0;o<32;o++){let s=bias[o],a=o*128;
    for(let i=0;i<64;i++)s+=pr[a+i]*v[at+i];for(let i=0;i<64;i++)s+=pr[a+64+i]*h[at+i];
    z+=ow[o]*Math.max(0,s)
   }out[t]=z
  }return out
 }
 function logits(text){
  const n=text.length,out=new Float32Array(n);if(!n)return out;
  const f=featureMatrix(text,cfg.useSyllable);
  for(const w of windows(n)){const x=new Uint16Array(w.pad*FEATURES);x.set(f.subarray(w.start*FEATURES,w.end*FEATURES));const q=logitsFromFeatures(x,w.pad);
   out.set(q.subarray(w.lo-w.start,w.hi-w.start),w.lo)
  }return out
 }
 function tokenize(text){
  const out=[];for(const r of runs(text)){if(!r.thai){out.push(...tokenizeOther(r.text));continue}
   const s=r.text;if(s.length===1){out.push(s);continue}
   const z=logits(s);let start=0;for(let i=1;i<s.length;i++)if(legal(s,i)&&z[i]>cfg.threshold){out.push(s.slice(start,i));start=i}out.push(s.slice(start))
  }return out
 }
 function segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return {text,start,end}})}
 return {tokenize,segment,logits,logitsFromFeatures,cfg}
}
export function createEnsemble(cfg,a,b){
 function logits(text){const x=a.logits(text),y=b.logits(text);for(let i=0;i<x.length;i++)x[i]=(1-cfg.alpha)*x[i]+cfg.alpha*y[i];return x}
 function tokenize(text){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...tokenizeOther(r.text));continue}const s=r.text,z=logits(s);let start=0;for(let i=1;i<s.length;i++)if(legal(s,i)&&z[i]>cfg.threshold){out.push(s.slice(start,i));start=i}out.push(s.slice(start))}return out}
 function segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return {text,start,end}})}
 return {tokenize,segment,logits,cfg}
}
// Score all fixed variants with the same individual logits (benchmark efficiency).
export function predictAll(text,a,b,cfg){
 const out={char:[],syllable:[],ensemble:[]};
 for(const r of runs(text)){
  if(!r.thai){const p=tokenizeOther(r.text);for(const k in out)out[k].push(...p);continue}
  const s=r.text,az=a.logits(s),bz=b.logits(s);
  for(const [k,z,th] of [['char',az,a.cfg.threshold],['syllable',bz,b.cfg.threshold],['ensemble',null,cfg.threshold]]){
   let start=0;
   for(let i=1;i<s.length;i++){const v=z?z[i]:Math.fround((1-cfg.alpha)*az[i]+cfg.alpha*bz[i]);if(legal(s,i)&&v>th){out[k].push(s.slice(start,i));start=i}}
   out[k].push(s.slice(start))
  }
 }
 return out
}
