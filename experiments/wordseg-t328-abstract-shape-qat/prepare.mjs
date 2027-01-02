import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const src=fs.readFileSync('../T274-width-oof/runtime-20/runtime.mjs','utf8');
const literal='let A=0,M=0;for(let e=1;e<=5;e++)A=Math.imul(A,16777619)+(t.charCodeAt(l-e)||0)>>>0,M=Math.imul(M,16777619)+(t.charCodeAt(l+e-1)||0)>>>0,O+=n(N(A,21+2*(e-1)))+n(N(M,22+2*(e-1)));';
const cls='const abstractC=c=>!c?0:/^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:/^[ก-ฮ]$/u.test(c)?3:/^[เแโใไ]$/u.test(c)?4:/^[ะาๅำ]$/u.test(c)?5:/^[ัิีึืฺุู]$/u.test(c)?6:/^[่้๊๋]$/u.test(c)?7:8;function abstractG(s,a,b){let x=0;for(let j=a;j<b;j++)x=(Math.imul(x,16777619)+abstractC(s[j]))>>>0;return x}';
const shape10='for(let j=0;j<5;j++)O+=n(N(abstractG(t,l-j-1,l),41+j))+n(N(abstractG(t,l,l+j+1),46+j));';
const shapeRest='for(let j=1;j<=3;j++)O+=n(N(abstractG(t,l-j,l+j),51+j));O+=n(N(r,55))+n(N(y,56))+n(N((a[(i-1)*6+5]||0)+Math.imul(y,8191),57))+n(N(y+Math.imul(a[(i+1)*6+5]||0,8191),58))+n(N((sy[i-1]?.text.length||0)+16*(sy[i+1]?.text.length||0),59))+n(N((l===d.start?1:0)+2*(l===d.end-1?1:0),60))+n(N(Math.min(10,l)+16*Math.min(10,t.length-l),61));';
function comp(s){return brotliCompressSync(s.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}})}
const out={base:{plain:Buffer.byteLength(src),brotli:comp(src).length}};
for(const arm of ['zero','add','replace']){
 let s=src;function change(a,b){if(s.split(a).length!==2)throw Error('not unique '+a);s=s.replace(a,b)}
 change('function j(e,t){',cls+'function j(e,t){');
 if(arm==='add'){
  change('let{sy:l,x:a,local:o}=r,s=new Float32Array','let{sy:l,x:a,local:o}=r,sy=l,s=new Float32Array');
  change(literal,literal+shape10+shapeRest);
 }else if(arm==='replace')change(literal,shape10);
 const d='runtime-'+arm;fs.mkdirSync(d,{recursive:true});fs.copyFileSync('../T274-width-oof/runtime-20/abbr-model.br',d+'/abbr-model.br');fs.writeFileSync(d+'/runtime.mjs',s);fs.writeFileSync(d+'/runtime.br',comp(s));
 out[arm]={plain:Buffer.byteLength(s),brotli:comp(s).length};
}
fs.writeFileSync('runtime-size-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
