import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const base=fs.readFileSync('../T274-width-oof/runtime-20/runtime.mjs','utf8');
for(let w of [21,22]){
 let source=base;
 function change(from,to){if(source.split(from).length!==2)throw Error('not exactly one '+from);source=source.replace(from,to)}
 change('L=1048575','L='+((1<<w)-1));change('n!==1<<20','n!==1<<'+w);
 const d='runtime-'+w;fs.mkdirSync(d,{recursive:true});fs.copyFileSync('../rebuild/template-20/abbr-model.br',d+'/abbr-model.br');fs.writeFileSync(d+'/runtime.mjs',source);fs.writeFileSync(d+'/runtime.br',brotliCompressSync(source.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}));
}
