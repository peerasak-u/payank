import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{brotliCompressSync,brotliDecompressSync,constants}from'node:zlib';import{build}from'../payank-t173-minify/build-tools/node_modules/esbuild/lib/main.js';import{minify}from'../payank-t173-minify/build-tools/node_modules/terser/main.js';
const P=process.cwd(),W=path.dirname(P),src=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2',work=P+'/build-source-private';fs.cpSync(src,work,{recursive:true});
const a=fs.readFileSync(src+'/abbr-model.bin'),ab=brotliCompressSync(a,{params:{[constants.BROTLI_PARAM_QUALITY]:11}});if(!brotliDecompressSync(ab).equals(a))throw Error('abbr bytes');
const p=work+'/learned-abbr.mjs',s=fs.readFileSync(p,'utf8'),needle="fs.readFileSync(new URL('./abbr-model.bin',import.meta.url))";if(s.split(needle).length!==2)throw Error('source pattern');
fs.writeFileSync(p,"import{brotliDecompressSync}from'node:zlib';\n"+s.replace(needle,"brotliDecompressSync(fs.readFileSync(new URL('./abbr-model.br',import.meta.url)))"));
const built=await build({entryPoints:[work+'/runtime.mjs'],bundle:true,write:false,platform:'node',format:'esm',target:'node18',minify:true,treeShaking:true,legalComments:'none'});
const o=await minify(built.outputFiles[0].text,{module:true,ecma:2022,compress:{passes:2,unsafe:false,pure_getters:false,keep_fargs:true},mangle:{toplevel:true},format:{comments:false,semicolons:true,ascii_only:false}});
const code=o.code.trim()+'\n';if(code.split('import.meta.url').length!==3)throw Error('asset-url occurrences');const templ=code.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__');
const br=brotliCompressSync(Buffer.from(templ),{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_MODE]:constants.BROTLI_MODE_TEXT}});if(brotliDecompressSync(br).toString()!==templ)throw Error('code bytes');
const loader="import{readFileSync as r}from'node:fs';import{brotliDecompressSync as d}from'node:zlib';const s=d(r(new URL('./runtime.br',import.meta.url))).toString().replaceAll('__PAYANK_ASSET_BASE__',JSON.stringify(import.meta.url));const m=await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));export const tokenize=m.tokenize,createModel=m.createModel;\n";
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),arms={};
for(const kind of ['abbr-br','full-br']){
 const d=P+'/packages/'+kind;fs.mkdirSync(d,{recursive:true});for(const f of ['weights.rans','result.json'])fs.copyFileSync(src+'/'+f,d+'/'+f);
 fs.writeFileSync(d+'/abbr-model.br',ab);fs.writeFileSync(d+'/runtime.mjs',kind==='abbr-br'?code:loader);
 if(kind==='full-br')fs.writeFileSync(d+'/runtime.br',br);
 fs.writeFileSync(d+'/node-loader.mjs',"export{tokenize}from'./runtime.mjs';\n");
 const names=fs.readdirSync(d);arms[kind]={bytes:names.reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0),files:Object.fromEntries(names.sort().map(f=>[f,sha(d+'/'+f)]))}
}
const out={scope:'Stored package only, lossless original abbr float bytes and exact bundled JS compressed. Model parameter count and expanded RAM unchanged; builtin node:zlib only, no external runtime dependency.',base:60219,abbrOriginalBytes:a.length,abbrBrotliBytes:ab.length,codeExpandedBytes:Buffer.byteLength(code),codeBrotliBytes:br.length,arms};fs.writeFileSync('size-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({abbr:ab.length,code:br.length,sizes:Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,v.bytes]))}));
