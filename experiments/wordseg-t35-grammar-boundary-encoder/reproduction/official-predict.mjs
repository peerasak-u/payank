import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import{pathToFileURL}from'node:url';
const root=process.env.PAYANK_WORKDIR||process.cwd();const [arm,name]=process.argv.slice(2);
const p=arm==='T25'?root+'/arena-t25-nodict-contrast/package':root+'/arena-t35-grammar-boundary-encoder/package-'+arm;
const f=arm==='T25'?root+'/arena-t25-nodict-contrast/models/frozen.json':root+'/arena-t35-grammar-boundary-encoder/frozen-'+arm+'.json';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),cfg=JSON.parse(fs.readFileSync(f));let size=0;
for(const [k,h] of Object.entries(cfg.files)){const b=fs.readFileSync(path.join(p,k));if(sha(b)!==h)throw Error('frozen mismatch '+k);size+=b.length}
if(size!==cfg.rawBytes)throw Error('size mismatch');
const dir=root+'/verification/benchmark',checks=JSON.parse(fs.readFileSync(dir+'/checksums.json','utf8')),raw=fs.readFileSync(dir+'/data/'+name+'.jsonl');
if(sha(raw)!==checks[name+'.jsonl'])throw Error('set pin');
const{tokenize}=await import(pathToFileURL(p+'/node-loader.mjs'));
const arr=raw.toString().trim().split('\n').map(JSON.parse);let out=[];
for(const r of arr){const tokens=tokenize(r.text);if(tokens.join('')!==r.text)throw Error('lossless invariant');out.push(JSON.stringify({id:r.id,tokens}))}
process.stdout.write(out.join('\n')+'\n');
