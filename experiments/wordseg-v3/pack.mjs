import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';import {manifest,verify} from './model.mjs';
export function pack(id,dir){
 const dev=manifest.dev,r=dev.results.find(x=>x.id===(id==='gap'?dev.span.base:id));if(!r)throw Error('unknown model '+id);
 const b=JSON.parse(fs.readFileSync('base/v2-frozen.json')).development.results.find(x=>x.id==='hybrid256');
 const meta={n:r.n,mode:r.mode,scale:r.scale,threshold:r.threshold,base:{n:b.n,scale:b.scale,threshold:b.threshold,useStats:b.useStats}};
 if(id==='gap')Object.assign(meta,{spanN:dev.span.n,spanScale:dev.span.scale,lambda:dev.span.lambda,bias:dev.span.bias,prune:dev.span.prune});
 const files=['runtime.mjs','inference.mjs','node-loader.mjs','base/runtime.mjs','base/v1-runtime.mjs','base/hybrid256.bin','base/stats.bin',...fs.readdirSync('base/payank/dist').filter(n=>n.endsWith('.js')).map(n=>'base/payank/dist/'+n)];
 for(const f of files){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(f,p)}
 fs.copyFileSync('models/'+r.id+'.bin',dir+'/weights.bin');files.push('weights.bin');if(id==='gap'){fs.copyFileSync('models/gap64.bin',dir+'/span.bin');files.push('span.bin')}
 fs.writeFileSync(dir+'/config.json',JSON.stringify(meta));files.push('config.json');
 const all=Buffer.concat(files.map(f=>fs.readFileSync(path.join(dir,f))));return {id,rawBytes:all.length,gzipBytes:gzipSync(all).length,files}
}
if(process.argv[1]?.endsWith('/pack.mjs')){verify();const id=process.argv[2]||manifest.dev.selected;console.log(pack(id,process.argv[3]||'payload/'+id))}
