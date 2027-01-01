import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{brotliCompressSync,brotliDecompressSync,constants}from'node:zlib';import{build}from'../payank-t173-minify/build-tools/node_modules/esbuild/lib/main.js';import{minify}from'../payank-t173-minify/build-tools/node_modules/terser/main.js';
const P=process.cwd(),W=path.dirname(P),src=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2',work=P+'/cached/build-source-private';fs.cpSync(src,work,{recursive:true});
const a=fs.readFileSync(src+'/abbr-model.bin'),ab=brotliCompressSync(a,{params:{[constants.BROTLI_PARAM_QUALITY]:11}});if(!brotliDecompressSync(ab).equals(a))throw Error('abbr bytes');
const p=work+'/learned-abbr.mjs',s=fs.readFileSync(p,'utf8'),needle="fs.readFileSync(new URL('./abbr-model.bin',import.meta.url))";if(s.split(needle).length!==2)throw Error('source pattern');
fs.writeFileSync(p,"import{brotliDecompressSync}from'node:zlib';\n"+s.replace(needle,"brotliDecompressSync(fs.readFileSync(new URL('./abbr-model.br',import.meta.url)))"));
// append optional head only; original tokenizer remains untouched
fs.copyFileSync(P+'/cached-long-head.mjs',work+'/long-head.mjs');
const runtimePath=work+'/runtime.mjs';
let rt=fs.readFileSync(runtimePath,'utf8');
rt=rt.replace("import{runs}","import{runs,syllableFeatures}").replace("function tokenize(text){","function tokenize(text,cache){").replace("const z=model.boundary(q.text);","const f=cache?syllableFeatures(q.text):undefined;if(cache)cache.push({q,f});const z=model.boundary(q.text,f);");
rt=rt.replace("let m;export function tokenize(t){","let m;export function tokenizeCached(t,cache){").replace("return m.tokenize(t)}","return m.tokenize(t,cache)}\nexport function tokenize(t){return tokenizeCached(t)}");
fs.writeFileSync(runtimePath,rt);

fs.appendFileSync(work+'/runtime.mjs',"\nexport{tokenizeLong}from'./long-head.mjs';\n");
const built=await build({entryPoints:[work+'/runtime.mjs'],bundle:true,write:false,platform:'node',format:'esm',target:'node18',minify:true,treeShaking:true,legalComments:'none'});
const o=await minify(built.outputFiles[0].text,{module:true,ecma:2022,compress:{passes:2,unsafe:false,pure_getters:false,keep_fargs:true},mangle:{toplevel:true},format:{comments:false,semicolons:true,ascii_only:false}});
const code=o.code.trim()+'\n';if(code.split('import.meta.url').length!==4)throw Error('asset-url occurrences');const templ=code.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__');
const br=brotliCompressSync(Buffer.from(templ),{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_MODE]:constants.BROTLI_MODE_TEXT}});if(brotliDecompressSync(br).toString()!==templ)throw Error('code bytes');
const loader="import{readFileSync as r}from'node:fs';import{brotliDecompressSync as d}from'node:zlib';const s=d(r(new URL('./runtime.br',import.meta.url))).toString().replaceAll('__PAYANK_ASSET_BASE__',JSON.stringify(import.meta.url));const m=await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));export const tokenize=m.tokenize,createModel=m.createModel,tokenizeLong=m.tokenizeLong;\n";
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),arms={};
for(const kind of ['4096','8192']){
 const d=P+'/cached/packages/'+kind;fs.mkdirSync(d,{recursive:true});for(const f of ['weights.rans','result.json'])fs.copyFileSync(src+'/'+f,d+'/'+f);
 fs.writeFileSync(d+'/abbr-model.br',ab);fs.writeFileSync(d+'/runtime.mjs',loader);
 fs.writeFileSync(d+'/runtime.br',br);
 const head=fs.readFileSync(P+'/head'+kind+'.bin'),cfg=JSON.parse(fs.readFileSync(P+'/head'+kind+'.json'));const buf=Buffer.alloc(16+head.length);buf.writeDoubleLE(cfg.scale,0);buf.writeDoubleLE(cfg.bias,8);head.copy(buf,16);fs.writeFileSync(d+'/head.bin',buf);
 fs.writeFileSync(d+'/node-loader.mjs',"export{tokenize,tokenizeLong}from'./runtime.mjs';\n");
 const names=fs.readdirSync(d);arms[kind]={bytes:names.reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0),files:Object.fromEntries(names.sort().map(f=>[f,sha(d+'/'+f)]))}
}
const out={scope:'Stored package only, lossless original abbr float bytes and exact bundled JS compressed. Model parameter count and expanded RAM unchanged; builtin node:zlib only, no external runtime dependency.',base:42587,abbrOriginalBytes:a.length,abbrBrotliBytes:ab.length,codeExpandedBytes:Buffer.byteLength(code),codeBrotliBytes:br.length,arms};fs.writeFileSync('cached/size-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({abbr:ab.length,code:br.length,sizes:Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,v.bytes]))}));
