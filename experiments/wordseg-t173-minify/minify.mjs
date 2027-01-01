import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{minify}from'./build-tools/node_modules/terser/main.js';
const P=process.cwd(),W=path.dirname(P),src=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2';
const files=d=>fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile()),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const base=files(src).reduce((s,f)=>s+fs.statSync(src+'/'+f).size,0);if(base!==60219)throw Error('base size');let arms={};
for(const kind of ['mangle','compress']){
 const d=P+'/packages/'+kind;fs.cpSync(src,d,{recursive:true});let jsBefore=0,jsAfter=0,unchanged=0;const changes={};
 for(const f of files(d)){
  const p=d+'/'+f,b=fs.statSync(p).size;
  if(!/\.(?:m?js)$/.test(f)){if(sha(p)!==sha(src+'/'+f))throw Error('binary/config changed');unchanged+=b;continue}
  const s=fs.readFileSync(p,'utf8'),o=await minify(s,{module:true,ecma:2022,compress:kind==='compress'?{passes:2,unsafe:false,pure_getters:false,keep_fargs:true}:false,mangle:{toplevel:true},format:{comments:false,semicolons:true,ascii_only:false}});
  if(typeof o.code!=='string')throw Error('minify');fs.writeFileSync(p,o.code+'\n');const z=fs.statSync(p).size;jsBefore+=b;jsAfter+=z;changes[f]={before:b,after:z};
 }
 arms[kind]={bytes:files(d).reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0),jsBefore,jsAfter,unchanged,changes,files:Object.fromEntries(files(d).sort().map(f=>[f,sha(d+'/'+f)]))};
}
const out={scope:'Terser@5.44.1 build-time packaging only. All non-JS files byte-identical. Raw JS minify per module; no runtime dependency added.',base,arms};fs.writeFileSync('size-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({base,sizes:Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,v.bytes]))}));
