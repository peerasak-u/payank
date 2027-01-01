import fs from'node:fs';import crypto from'node:crypto';import path from'node:path';import {pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),R=process.env.PAYANK_WORKDIR||process.cwd(),f=JSON.parse(fs.readFileSync(P+'/frozen-fit.json')),id=f.bestWithin69034Bytes,arm=f.arms.find(a=>a.id===id);
for(const [root,files]of [['final',arm.files],['trimmed',arm.trimmedFiles]])for(const[n,h]of Object.entries(files)){const b=fs.readFileSync(P+'/'+root+'/'+id+'/'+n);if(crypto.createHash('sha256').update(b).digest('hex')!==h)throw Error('frozen package hash')}
const a=(await import(pathToFileURL(P+'/final/'+id+'/node-loader.mjs'))).tokenize,b=(await import(pathToFileURL(P+'/trimmed/'+id+'/node-loader.mjs'))).tokenize;
let n=0;const checksum=JSON.parse(fs.readFileSync(R+'/verification/benchmark/checksums.json')),by={};for(const name of ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']){
 const file=name+'.jsonl',raw=fs.readFileSync(R+'/verification/benchmark/data/'+file);if(crypto.createHash('sha256').update(raw).digest('hex')!==checksum[file])throw Error('pin');let count=0;const h=crypto.createHash('sha256');
 for(const line of raw.toString().trim().split('\n')){const text=JSON.parse(line).text,p=a(text),q=b(text);if(JSON.stringify(p)!==JSON.stringify(q)||p.join('')!==text)throw Error('prediction mismatch');h.update(JSON.stringify(q));count++}
 by[name]={rows:count,predictionSha256:h.digest('hex')};n+=count;console.log(name,count,'parity');
}
if(n!==40073)throw Error('count');fs.writeFileSync(P+'/cap-parity-aggregate.json',JSON.stringify({scope:'Frozen QAT winner raw vs trimmed lossless package, raw benchmark texts only for parity, no labels/scoring/training.',id,rows:n,exact:n,by},null,2)+'\n')
