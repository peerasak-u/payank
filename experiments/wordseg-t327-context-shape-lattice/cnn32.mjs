// Compact prototype load and forward of T323's fixed 32-channel four-block model.
// Stored per tensor FP32 scale followed by signed int8 array; dequantize once.
const C=32,H=64,V=96;
export function readExpert(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let at=0;
 const next=n=>{const scale=v.getFloat32(at,true);at+=4;const q=new Int8Array(bytes.buffer,bytes.byteOffset+at,n),w=Float32Array.from(q,x=>x*scale);at+=n;return w};
 const E=next(V*C),layers=[];for(let l=0;l<4;l++)layers.push({D:next(3*C),A:next(C*H),B:next(H*C),a:next(H),b:next(C)});
 const w=next(C),b=next(1)[0];if(at!==bytes.length)throw Error('CNN artifact length');return {E,layers,w,b};
}
export function forward(p,text){
 const n=text.length,hidden=new Float32Array(n*C);for(let i=0;i<n;i++){
  const c=text.charCodeAt(i)-0xe00;if(c<=0||c>=V)throw Error('Thai context vocab');hidden.set(p.E.subarray(c*C,(c+1)*C),i*C);
 }
 let a=hidden;
 for(let l=0;l<4;l++){
  const d=1<<l,{D,A,B,a:biasA,b:biasB}=p.layers[l],h=new Float32Array(C),v=new Float32Array(H),out=new Float32Array(n*C);
  for(let i=0;i<n;i++){
   const base=i*C;for(let k=0;k<C;k++){const left=i+d<n?a[base+d*C+k]:0,right=i>=d?a[base-d*C+k]:0;h[k]=Math.fround(Math.fround(left*D[k])+Math.fround(a[base+k]*D[C+k]))+Math.fround(right*D[2*C+k]);}
   for(let j=0;j<H;j++){let sum=0;for(let k=0;k<C;k++)sum+=h[k]*A[k*H+j];v[j]=Math.max(0,Math.fround(sum)+biasA[j]);}
   for(let k=0;k<C;k++){let sum=0;for(let j=0;j<H;j++)sum+=v[j]*B[j*C+k];out[base+k]=Math.max(0,Math.fround(a[base+k]+Math.fround(sum))+biasB[k]);}
  }a=out;
 }
 const z=new Float32Array(n);for(let i=0;i<n;i++){let sum=0;for(let k=0;k<C;k++)sum+=a[i*C+k]*p.w[k];z[i]=Math.fround(sum)+p.b;}return z;
}
