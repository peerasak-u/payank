import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const src=fs.readFileSync('runtime-template.mjs','utf8'),br=brotliCompressSync(src.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
const sizes=[];
for(let k=0;k<3;k++){
 const dir='packages/f'+k,plain='plain/f'+k,base='../T342-seed-soup/packages/rounded-new-f'+k;
 fs.cpSync(base,dir,{recursive:true});fs.writeFileSync(dir+'/runtime.br',br);fs.copyFileSync('fold'+k+'-gate-private.bin',dir+'/initial-gate.bin');
 fs.cpSync(dir,plain,{recursive:true});fs.writeFileSync(plain+'/runtime.mjs',src);fs.unlinkSync(plain+'/runtime.br');
 const size=f=>fs.readdirSync(f).reduce((s,p)=>s+fs.statSync(f+'/'+p).size,0);
 sizes.push({fold:k,baseBytes:size(base),newBytes:size(dir),delta:size(dir)-size(base),newRuntimeBr:br.length,gateBytes:1032});
}
fs.writeFileSync('package-aggregate.json',JSON.stringify(sizes,null,2)+'\n');console.log(sizes)
