import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{build}from'../payank-t173-minify/build-tools/node_modules/esbuild/lib/main.js';import{minify}from'../payank-t173-minify/build-tools/node_modules/terser/main.js';
const P=process.cwd(),W=path.dirname(P),src=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2';
const a=await build({entryPoints:[src+'/runtime.mjs'],bundle:true,write:false,platform:'node',format:'esm',target:'node18',minify:true,treeShaking:true,legalComments:'none'});if(a.outputFiles.length!==1)throw Error('bundle');
const s=a.outputFiles[0].text,t=await minify(s,{module:true,ecma:2022,compress:{passes:2,unsafe:false,pure_getters:false,keep_fargs:true},mangle:{toplevel:true},format:{comments:false,semicolons:true,ascii_only:false}});
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),arms={};
for(const[k,code]of [['bundle',s],['bundle-terser',t.code]]){
 const d=P+'/packages/'+k;fs.mkdirSync(d,{recursive:true});
 for(const f of ['abbr-model.bin','weights.rans','result.json']){fs.copyFileSync(src+'/'+f,d+'/'+f);if(sha(src+'/'+f)!==sha(d+'/'+f))throw Error('weights/config')}
 fs.writeFileSync(d+'/runtime.mjs',code.trim()+'\n');fs.writeFileSync(d+'/node-loader.mjs',"export{tokenize}from'./runtime.mjs';\n");
 const names=fs.readdirSync(d);arms[k]={bytes:names.reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0),codeBytes:fs.statSync(d+'/runtime.mjs').size,files:Object.fromEntries(names.sort().map(f=>[f,sha(d+'/'+f)]))}
}
fs.writeFileSync('size-aggregate.json',JSON.stringify({scope:'Build-time esbuild/terser, no runtime dependencies; public runtime entry and root binary/config assets preserved.',base:60219,arms},null,2)+'\n');console.log(JSON.stringify(arms));
