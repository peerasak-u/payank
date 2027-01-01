import{syllableFeatures,legal}from'./base/syllable-features.mjs';import{fillFeatures}from'./neural-features.mjs';
export function createNeural(meta,bytes){const ts={};for(const[k,t]of Object.entries(meta.tensors)){if(t.type==='i8')ts[k]={a:new Int8Array(bytes.buffer,bytes.byteOffset+t.offset,t.n),s:t.scale};else{const v=new DataView(bytes.buffer,bytes.byteOffset+t.offset,t.n*4),a=new Float32Array(t.n);for(let i=0;i<t.n;i++)a[i]=v.getFloat32(4*i,true);ts[k]={a,s:1}}}
 const C=meta.channels,keys=['char.weight','syl.weight','shape.weight','pos.weight','length.weight'],dims=[12,8,4,3,3],E=keys.map(k=>ts[k]),stem=ts['stem.weight'],sb=ts['stem.bias'].a,head=ts['head.weight'],hb=ts['head.bias'].a[0];
 const layers=[0,1,2].map(k=>({dw:ts['dw.'+k+'.weight'],db:ts['dw.'+k+'.bias'].a,pw:ts['pw.'+k+'.weight'],pb:ts['pw.'+k+'.bias'].a,d:1<<k}));
 function boundary(text,sf=syllableFeatures(text)){const n=text.length,F=fillFeatures(text,sf,new Uint16Array(n*5)),v=new Float32Array(30),h=new Float32Array(n*C),a=new Float32Array(n*C),d=new Float32Array(C);
 for(let i=0;i<n;i++){let k=0;for(let j=0;j<5;j++){const e=E[j],b=F[i*5+j]*dims[j];for(let m=0;m<dims[j];m++)v[k++]=e.a[b+m]*e.s}for(let j=0;j<C;j++){let z=0;const b=j*30;for(let k=0;k<30;k++)z+=v[k]*stem.a[b+k];h[i*C+j]=Math.max(0,z*stem.s+sb[j])}}
 for(const l of layers){for(let i=0;i<n;i++){for(let j=0;j<C;j++){let z=h[i*C+j]*l.dw.a[j*3+1];if(i>=l.d)z+=h[(i-l.d)*C+j]*l.dw.a[j*3];if(i+l.d<n)z+=h[(i+l.d)*C+j]*l.dw.a[j*3+2];d[j]=Math.max(0,z*l.dw.s+l.db[j])}
 for(let j=0;j<C;j++){let z=0;const b=j*C;for(let k=0;k<C;k++)z+=d[k]*l.pw.a[b+k];a[i*C+j]=h[i*C+j]+.5*Math.max(0,z*l.pw.s+l.pb[j])}}
 h.set(a)}
 const z=new Float32Array(n).fill(-Infinity);for(let i=1;i<n;i++){if(!legal(text,i))continue;let s=0;for(let j=0;j<C;j++)s+=h[i*C+j]*head.a[j];z[i]=s*head.s+hb}return z
 }return{boundary}
}
