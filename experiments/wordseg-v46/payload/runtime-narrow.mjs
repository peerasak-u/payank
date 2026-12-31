import {makeHead} from './head.mjs';
import {convW} from './kernels.mjs';
/* Pure JS inference for the trained tiny bidirectional Conv-BiLSTM.
 * Int8 per-tensor quantized weights dequantized to Float32 on load.
 * No PyTorch, ONNX, Intl.Segmenter, network or external word dictionary.
 */
import {featureMatrix,windows,runs,legal,tokenizeOther,FEATURES} from './features-narrow.mjs';
function decodeTensor(bytes,t){
 const out=new Float32Array(t.n),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(t.type==='f32')for(let i=0;i<t.n;i++)out[i]=view.getFloat32(t.offset+i*4,true);
 else if(t.type==='i8')for(let i=0;i<t.n;i++)out[i]=view.getInt8(t.offset+i)*t.scale;
 else if(t.type==='q4g64')for(let i=0;i<t.n;i++){const b=view.getUint8(t.offset+(i>>1)),q=((b>>((i&1)*4))&15)-8;out[i]=q*view.getFloat32(t.scaleOffset+4*Math.floor(i/t.group),true)}
 else throw Error('unknown tensor type');
 return out;
}
const sigmoid=x=>1/(1+Math.exp(-x));
function transposeConv(w,cout,cin,K){
 const t=new Float32Array(w.length);
 for(let o=0;o<cout;o++)for(let k=0;k<K;k++)for(let c=0;c<cin;c++)t[(o*K+k)*cin+c]=w[(o*cin+c)*K+k];return t
}
function conv(input,n,cin,cout,K,weight,bias,out,outDim,shift,dilation=1){convW(input,n,cin,cout,K,weight,bias,out,outDim,shift,dilation,false)}

function lstm(input,n,Wih,Whh,bih,bhh,reverse,out,shift,D,H){
 const G=4*H,h=new Float32Array(H),c=new Float32Array(H),g=new Float32Array(G);
 for(let j=0;j<n;j++){const t=reverse?n-1-j:j,at=t*D;
  for(let i=0;i<G;i++){let x=bih[i]+bhh[i],r=i*D,q=i*H;for(let k=0;k<D;k++)x+=Wih[r+k]*input[at+k];for(let k=0;k<H;k++)x+=Whh[q+k]*h[k];g[i]=x}
  for(let k=0;k<H;k++){const i=sigmoid(g[k]),f=sigmoid(g[H+k]),v=Math.tanh(g[2*H+k]),o=sigmoid(g[3*H+k]);c[k]=f*c[k]+i*v;h[k]=o*Math.tanh(c[k]);out[t*2*H+shift+k]=h[k]}
 }
}
function embed(table,id,d,out,k){const off=id*d;for(let i=0;i<d;i++)out[k+i]=table[off+i]}
export function createModel(cfg,bytes){
 if(bytes.byteLength!==cfg.bytes)throw Error('incorrect binary length');
 const w=Object.fromEntries(Object.entries(cfg.tensors).map(([k,v])=>[k,decodeTensor(bytes,v)]));
 const conv3=transposeConv(w['conv3.weight'],32,80,3),conv5=transposeConv(w['conv5.weight'],32,80,5);
 const blockKernels=cfg.mode.startsWith('dilated')?Array.from({length:5},(_,l)=>transposeConv(w['blocks.'+l+'.weight'],64,64,3)):null;
 const head=makeHead(w['proj.weight'],w['proj.bias'],64,48);
 function logitsFromFeatures(x,n){
  const e=new Float32Array(n*80);
  for(let j=0;j<n;j++){const at=j*FEATURES,o=j*80;embed(w['char.weight'],x[at],24,e,o);embed(w['ngram.weight'],x[at+1],16,e,o+24);embed(w['ngram.weight'],x[at+2],16,e,o+40);
   embed(w['syllable.weight'],x[at+3],16,e,o+56);embed(w['pos.weight'],x[at+4],4,e,o+72);embed(w['pos.weight'],x[at+5],4,e,o+76);
  }
  const v=new Float32Array(n*64);
  conv(e,n,80,32,3,conv3,w['conv3.bias'],v,64,0);conv(e,n,80,32,5,conv5,w['conv5.bias'],v,64,32);
  let h=v,HOUT=96;
  if(cfg.mode.startsWith("dilated")){
   HOUT=64;for(let l=0;l<5;l++){const sh=new Float32Array(n*64);conv(h,n,64,64,3,blockKernels[l],w["blocks."+l+".bias"],sh,64,0,2**l);for(let i=0;i<sh.length;i++)sh[i]=Math.fround(h[i]+.5*sh[i]);h=sh;}
  }else for(let layer=0;layer<2;layer++){
   const sh=new Float32Array(n*96),D=layer===0?64:96,H=48;
   for(const [rev,shift,post] of [[false,0,''],[true,48,'_reverse']]){
    const k='lstm.';lstm(h,n,w[k+'weight_ih_l'+layer+post],w[k+'weight_hh_l'+layer+post],w[k+'bias_ih_l'+layer+post],w[k+'bias_hh_l'+layer+post],rev,sh,shift,D,H)
   }h=sh;
  }
  const out=new Float32Array(n),pr=w['proj.weight'],bias=w['proj.bias'],ow=w['out.weight'],ob=w['out.bias'][0];
  const mw=w['morph.weight'],mb=w['morph.bias']?.[0];
  if(HOUT!==64)throw Error('unsupported head');const act=head(v,h,n);
  for(let t=0;t<n;t++){let z=ob,zm=mb||0;for(let o=0;o<48;o++){const u=act[t*48+o];z+=ow[o]*u;if(mw)zm+=mw[o]*u;}
   if((cfg.mode==='cascade'||cfg.mode==='dilated-morphcascade'))z+=ow[48]*sigmoid(zm);out[t]=z;
  }return out
 }
 function logits(text,features=null){
  const n=text.length,out=new Float32Array(n);if(!n)return out;
  const f=features??featureMatrix(text,cfg.useSyllable);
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
