import fs from 'node:fs';import crypto from 'node:crypto';import {tokenize} from './full-package/node-loader.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(fs.readFileSync('full-package-frozen.json','utf8'));
for(const [f,h] of Object.entries(cfg.files))if(sha(fs.readFileSync('full-package/'+f))!==h)throw Error('frozen mismatch');
const name=process.argv[2],dir='../../verification/benchmark',checks=JSON.parse(fs.readFileSync(dir+'/checksums.json','utf8'));
if(!['tud','pud','ws160','vistec','bestdd','orchidndd','khm'].includes(name))throw Error('set');
const raw=fs.readFileSync(dir+'/data/'+name+'.jsonl');if(sha(raw)!==checks[name+'.jsonl'])throw Error('set pin');
const arr=raw.toString().trim().split('\n').map(JSON.parse);
for(const r of arr){const tokens=tokenize(r.text);if(tokens.join('')!==r.text)throw Error('lossless invariant');process.stdout.write(JSON.stringify({id:r.id,tokens})+'\n')}
