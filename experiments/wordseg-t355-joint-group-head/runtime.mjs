import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const src=fs.readFileSync('../T274-width-oof/runtime-20/runtime.mjs','utf8');
const a=src.indexOf('O=n(N(r,0));'),b=src.indexOf('s[l]=O*e.scale+e.bias',a);
if(a<0||b<0)throw Error('runtime anchor');
const end=b+'s[l]=O*e.scale+e.bias'.length;
const replacement='G0=n(N(r,0))+n(N(a[f],1,r)),G1=0;for(let e=1;e<5;e++)G1+=n(N(a[f+e],e+1,r));let G2=n(N(a[f+5],6,r))+n(N(g,7))+n(N(h,8))+n(N(h,9,r)),G3=n(N(g+(y<<13),10))+n(N(h+(y<<14),11))+n(N(h+(p<<14),12))+n(N(g+(p<<13),13)),G4=n(N(c,14,r))+n(N(u,15,r))+n(N(g+(m<<13),16))+n(N(g+(w<<13),17))+n(N(h+(m<<14),18))+n(N(h+(w<<14),19))+n(N(h+(x<<14),20)),G5=0,G6=0,A=0,M=0;for(let e=1;e<=5;e++)A=Math.imul(A,16777619)+(t.charCodeAt(l-e)||0)>>>0,M=Math.imul(M,16777619)+(t.charCodeAt(l+e-1)||0)>>>0,G5+=n(N(A,21+2*(e-1))),G6+=n(N(M,22+2*(e-1)));let z=(G0+G1+G2+G3+G4+G5+G6)*e.scale+e.bias,hg=Math.max(0,1-Math.abs(z+.3)/2);if(e.head&&hg>0){let F=e.scale,H=e.head,X=[G0*F/Math.sqrt(2),G1*F*.5,G2*F*.5,G3*F*.5,G4*F/Math.sqrt(7),G5*F/Math.sqrt(5),G6*F/Math.sqrt(5)],U=H[72];for(let j=0;j<8;j++){let p=H[56+j];for(let k=0;k<7;k++)p+=H[7*j+k]*X[k];U+=H[64+j]*Math.max(0,p)}z+=.75*hg*Math.tanh(U)}s[l]=z';
const s=src.slice(0,a)+replacement+src.slice(end);
fs.mkdirSync('runtime',{recursive:true});fs.copyFileSync('../T274-width-oof/runtime-20/abbr-model.br','runtime/abbr-model.br');fs.writeFileSync('runtime/runtime.mjs',s);fs.writeFileSync('runtime/runtime.br',brotliCompressSync(s.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}));
console.log({plain:Buffer.byteLength(s),br:fs.statSync('runtime/runtime.br').size}); 
