import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';
export function pack(v,dir){
 if(typeof v==='string')v={id:v,parts:[v],alpha:0,lambda:0,threshold:JSON.parse(fs.readFileSync('models/'+v+'.json')).threshold};
 const files=['features.mjs','runtime.mjs','variant.mjs','span.mjs','node-loader.mjs',...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n)];
 for(const f of files){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(f,p)}
 const config={id:v.id,parts:v.parts,alpha:v.alpha,lambda:v.lambda||0,threshold:v.threshold,kind:v.kind,lexWeight:v.lexWeight||0};fs.writeFileSync(dir+'/config.json',JSON.stringify(config));files.push('config.json');
 for(const id of v.parts){const cfg=JSON.parse(fs.readFileSync('models/'+id+'.json'));delete cfg.dev;fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(cfg));fs.copyFileSync('models/'+id+'.bin',dir+'/'+id+'.bin');files.push(id+'.json',id+'.bin')}
 if(v.lambda){fs.copyFileSync('models/span.bin',dir+'/span.bin');files.push('span.bin')}
 if(v.kind==='hybrid'){
 const h=['q4.mjs','runtime.mjs','config.json','stats.q4','base.q4','residual.q4','span.q4','base/runtime.mjs','base/v1-runtime.mjs',...fs.readdirSync('hybrid-v3/base/payank/dist').filter(n=>n.endsWith('.js')).map(n=>'base/payank/dist/'+n)].map(n=>'hybrid-v3/'+n);
 for(const f of h){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(f,p);files.push(f)}
 }
 if(v.lexWeight)for(const f of ['lex/lookup.mjs','lex/words.bloom','lex/metadata.json','lex/NOTICE']){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(f,p);files.push(f)}
 const bytes=Buffer.concat(files.map(f=>fs.readFileSync(path.join(dir,f))));if(bytes.length>1000000)throw Error('over 1 MB raw');return {id:v.id,rawBytes:bytes.length,gzipBytes:gzipSync(bytes).length,files};
}
if(process.argv[1]?.endsWith('/pack.mjs')){const key=process.argv[2];const f=JSON.parse(fs.readFileSync('models/frozen.json'));const v=key?f.variants.find(v=>v.id===key):f.selection;if(!v)throw Error('missing model');console.log(pack(v,process.argv[3]||'payload/'+v.id))}
