import fs from'node:fs';import crypto from'node:crypto';import path from'node:path';import {pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd();
const model=JSON.parse(fs.readFileSync(P+'/trim-aggregate.json')).models['T114-hardS'],a=(await import(pathToFileURL(W+'/'+model.source+'/node-loader.mjs'))).tokenize,b=(await import(pathToFileURL(P+'/packages/T114-hardS/node-loader.mjs'))).tokenize;
let n=0;const checksum=JSON.parse(fs.readFileSync(R+'/verification/benchmark/checksums.json')),by={};for(const name of ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']){
 const file=name+'.jsonl',raw=fs.readFileSync(R+'/verification/benchmark/data/'+file);if(crypto.createHash('sha256').update(raw).digest('hex')!==checksum[file])throw Error('pin');let count=0;const h=crypto.createHash('sha256');
 for(const line of raw.toString().trim().split('\n')){const text=JSON.parse(line).text,p=a(text),q=b(text);if(JSON.stringify(p)!==JSON.stringify(q)||p.join('')!==text)throw Error('prediction mismatch');h.update(JSON.stringify(q));count++}
 by[name]={rows:count,predictionSha256:h.digest('hex')};n+=count;console.log(name,count,'parity');
}
if(n!==40073)throw Error('count');fs.writeFileSync(P+'/parity-aggregate.json',JSON.stringify({scope:'Raw pinned official text only, no labels or scoring. Compare pretrim vs trim tokenizer output after exact weight restoration. No training or model selection.',rows:n,exact:n,by},null,2)+'\n')
