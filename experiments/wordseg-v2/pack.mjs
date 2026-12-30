import fs from 'node:fs';import path from 'node:path';
import {gzipSync} from 'node:zlib';import {manifest,verify} from './model.mjs';
export function pack(id,dir){
 const dev=manifest.development,c=['span','structured'].includes(id)?dev[id]:null,b=dev.results.find(x=>x.id===(c?c.base:id));if(!b)throw Error('not a v2 model');
 fs.mkdirSync(dir,{recursive:true});
 const meta={n:b.n,useStats:b.useStats,scale:b.scale,threshold:b.threshold};
 if(c)Object.assign(meta,{spanN:c.n,spanScale:c.scale,prune:c.prune,lambda:c.lambda,bias:c.bias});
 const files=['runtime.mjs','v1-runtime.mjs','inference.mjs','node-loader.mjs',...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n)];
 for(const f of files){const dst=path.join(dir,f);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(f,dst)}
 fs.copyFileSync('models/'+b.id+'.bin',dir+'/weights.bin');files.push('weights.bin');
 if(b.useStats){fs.copyFileSync('models/stats.bin',dir+'/stats.bin');files.push('stats.bin')}
 if(c){fs.copyFileSync('models/'+id+'128.bin',dir+'/span.bin');files.push('span.bin')}
 fs.writeFileSync(dir+'/config.json',JSON.stringify(meta));files.push('config.json');
 const bytes=Buffer.concat(files.map(f=>fs.readFileSync(path.join(dir,f))));
 return {id,files,rawBytes:bytes.length,gzipBytes:gzipSync(bytes).length}
}
if(process.argv[1]?.endsWith('/pack.mjs')){verify();const id=process.argv[2]||manifest.development.selected;console.log(pack(id,process.argv[3]||'payload/'+id))}
