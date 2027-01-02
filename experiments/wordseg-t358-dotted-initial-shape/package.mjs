import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const src=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8'),shape=fs.readFileSync('shape.mjs','utf8').replace(/export function/g,'function');
if(!src.includes('I=Q(JSON.parse')||!src.includes('export{Q as createModel,T as tokenize}'))throw Error('native wrapper unexpected');
const edited=src.replace('I=Q(JSON.parse','I=Q2(JSON.parse').replace('export{Q as createModel,T as tokenize}',shape+'\nfunction Q2(cfg,w){const m=Q(cfg,w);return{boundary:m.boundary,tokenize:t=>protectInitials(t,m.tokenize(t))}}\nexport{Q2 as createModel,T as tokenize}');
const br=brotliCompressSync(edited.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
let out=[];
for(let k=0;k<3;k++){
 const base='../T342-seed-soup/packages/rounded-new-f'+k,dir='packages/f'+k,plain='plain/f'+k;
 fs.cpSync(base,dir,{recursive:true});fs.writeFileSync(dir+'/runtime.br',br);
 fs.cpSync(dir,plain,{recursive:true});fs.writeFileSync(plain+'/runtime.mjs',edited);fs.unlinkSync(plain+'/runtime.br');
 const size=d=>fs.readdirSync(d).reduce((s,p)=>s+fs.statSync(d+'/'+p).size,0);
 out.push({fold:k,base:size(base),new:size(dir),delta:size(dir)-size(base),runtimeBr:br.length,weightsUnchanged:fs.readFileSync(base+'/weights.rans').equals(fs.readFileSync(dir+'/weights.rans'))});
}
fs.writeFileSync('package-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
