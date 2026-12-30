import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';import {manifest,verify,ids} from './model.mjs';
export function pack(id,dir){
 if(!ids.includes(id))throw Error('unknown model '+id);
 const files=['features.mjs','runtime.mjs','node-loader.mjs',...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n)];
 for(const f of files){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(f,p)}
 const cfg=JSON.parse(fs.readFileSync('models/'+id+'.json'));delete cfg.dev;
 fs.writeFileSync(dir+'/config.json',JSON.stringify(cfg));files.push('config.json');
 if(id==='ensemble'){
  for(const k of ['char','syllable']){const c=JSON.parse(fs.readFileSync('models/'+k+'.json'));delete c.dev;fs.writeFileSync(dir+'/'+k+'.json',JSON.stringify(c));fs.copyFileSync('models/'+k+'.bin',dir+'/'+k+'.bin');files.push(k+'.json',k+'.bin')}
 }else{fs.copyFileSync('models/'+id+'.bin',dir+'/weights.bin');files.push('weights.bin')}
 const bytes=Buffer.concat(files.map(f=>fs.readFileSync(path.join(dir,f))));
 return {id,rawBytes:bytes.length,gzipBytes:gzipSync(bytes).length,files}
}
if(process.argv[1]?.endsWith('/pack.mjs')){verify();const id=process.argv[2]||manifest.selected;console.log(pack(id,process.argv[3]||'payload/'+id))}
