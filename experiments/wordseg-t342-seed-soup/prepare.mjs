import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const src=fs.readFileSync('../T274-width-oof/runtime-20/runtime.mjs','utf8');
const start='function(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength),n=t.getUint32(8,!0);';
const finish='}(t("weights.rans"))';
const a=src.indexOf(start),b=src.indexOf(finish,a);if(a<0||b<0||src.indexOf(start,a+1)>=0)throw Error('unexpected packed decoder');
// Runtime decoder for exact sum of two original int8 code levels, encoded using a general int16 alphabet.
// Integer accumulator in existing native feature loop unchanged; scale=original/2 and mean bias.
const avg='function(e){const t=new DataView(e.buffer,e.byteOffset,e.byteLength),n=t.getUint32(0,true),k=t.getUint16(4,true);if(n!==(1<<20)||k<1||k>36||e.length<10+4*k)throw Error("packed soup size");const levels=new Int16Array(k),freq=new Uint16Array(k),cum=new Uint16Array(k),lut=new Uint8Array(4096);let c=0;for(let i=0;i<k;i++){levels[i]=t.getInt16(6+2*i,true);const f=t.getUint16(6+2*k+2*i,true);if(!f||c+f>4096)throw Error("freq");freq[i]=f;cum[i]=c;lut.fill(i,c,c+f);c+=f}if(c!==4096)throw Error("freq sum");let z=t.getUint32(6+4*k,true),off=10+4*k;const out=new Int16Array(n);for(let i=0;i<n;i++){const slot=z&4095,j=lut[slot];out[i]=levels[j];z=freq[j]*(z>>>12)+slot-cum[j];while(z<(1<<23)){if(off>=e.length)throw Error("truncated");z=256*z+e[off++]}}if(off!==e.length||z!==1<<23)throw Error("rans end");return out}';
const runtime=src.slice(0,a)+avg+src.slice(b+1); // old closing } removed, keep invocation.
for(const [arm,s]of [['rounded',src],['exact',runtime]]){
 const d='runtime-'+arm;fs.mkdirSync(d,{recursive:true});fs.copyFileSync('../T274-width-oof/runtime-20/abbr-model.br',d+'/abbr-model.br');fs.writeFileSync(d+'/runtime.mjs',s);fs.writeFileSync(d+'/runtime.br',brotliCompressSync(s.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}));
}
