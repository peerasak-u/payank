export function makeCNN(meta,weights){
 const C=meta.width,params={};
 for(const[k,v]of Object.entries(meta.weights)){
 const bytes=new Int8Array(weights.buffer,weights.byteOffset+v.offset,v.count);params[k]=Float32Array.from(bytes,x=>x*v.scale)
 }
 const D=meta.dilations,E=params.E,wh=params.w,bh=params.b[0];
 function delta(x){
 const n=x.length,a=new Float32Array(n*C),tmp=new Float32Array(n*C),h=new Float32Array(C);
 for(let i=0;i<n;i++){const id=x[i],at=i*C;if(id>0&&id<meta.vocab)a.set(E.subarray(id*C,(id+1)*C),at)}
 let curr=a,next=tmp;
 for(let l=0;l<D.length;l++){
 const d=D[l],dw=params['D'+l],pw=params['P'+l],b=params['b'+l];
 for(let i=0;i<n;i++){
 const at=i*C,lo=(i-d)*C,hi=(i+d)*C;
 for(let j=0;j<C;j++)h[j]=(i+d<n?curr[hi+j]*dw[j]:0)+curr[at+j]*dw[C+j]+(i>=d?curr[lo+j]*dw[2*C+j]:0);
 for(let k=0;k<C;k++){let z=curr[at+k]+b[k];for(let j=0;j<C;j++)z+=h[j]*pw[j*C+k];next[at+k]=Math.max(z,0)}
 }
 [curr,next]=[next,curr];
 }
 const out=new Float32Array(n);
 for(let i=0;i<n;i++){let z=bh;const a=i*C;for(let k=0;k<C;k++)z+=curr[a+k]*wh[k];out[i]=meta.maxResidual*Math.tanh(z)}
 return out
 }
 const grapheme=new Intl.Segmenter('th',{granularity:'grapheme'});
 function apply(text,z,threshold,zero=false){
 if(zero)return z;
 const elig=[];
 for(const p of grapheme.segment(text)){const t=p.index;if(t>0&&Number.isFinite(z[t])&&(meta.gate===null||Math.abs(z[t]-threshold)<=meta.gate))elig.push(t)}
 if(!elig.length)return z;
 const ids=new Uint8Array(text.length);for(let i=0;i<text.length;i++)ids[i]=text.charCodeAt(i)-0xe00;
 const d=delta(ids);for(const t of elig)z[t]+=d[t];return z
 }
 return {delta,apply}
}
