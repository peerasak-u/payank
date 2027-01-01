import fs from 'node:fs';import crypto from 'node:crypto';import {tokenize as t131} from '../../payank-recover/experiments/wordseg-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/node-loader.mjs';import {tokenize as t280} from '../T280-weighted-full/packages/weighted-s6101-ep4/runtime.mjs';import {tokenize as t292} from '../T292-balanced-span-full/packages/full-s6101-ep4/runtime.mjs';
// Exact frozen identity, not tunable; prediction on supplemental raw only after annotation freeze receipt.
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const R='../../payank-recover/experiments/wordseg-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/';
if(hash(R+'weights.rans')!=='04f7d7007c3094eb9890b5dfe95f3399067dfa17c8e9fe6390721ea1e5230714'||hash(R+'result.json')!=='bf453841583e264c93eba3c408cffb6973e7f75dc36191e5af8a3dab77cfc6ff'||hash(R+'abbr-model.bin')!=='7acd853b3be7489a7e2fd0da603172f3d5a86c845bee96de6f7fcc1a08293f1b')throw Error('T131 Pages identity');
for(const [dir,file,sha]of [['../T280-weighted-full/packages/weighted-s6101-ep4/','../T280-weighted-full/t280-model-manifest.json','0f1ed8e80ddacb148e29b2a4fcc69a46a3b05464b7b8b19512d4773c65d72d78'],['../T292-balanced-span-full/packages/full-s6101-ep4/','../T292-balanced-span-full/t292-model-manifest.json','147cf828c7a1a894201bfc92c74abc706134a3342634aba88efe6e7d1dbf9584']]){
 if(hash(file)!==sha)throw Error('manifest mismatch');const m=JSON.parse(fs.readFileSync(file));for(const x of m.files){const b=fs.readFileSync(dir+x.path);if(b.length!==x.bytes||hash(dir+x.path)!==x.sha256)throw Error('package mismatch')}
}
const name=process.argv[2],receipt=JSON.parse(fs.readFileSync('annotation-'+name+'-freeze-private.json'));
for(const [file,sha]of Object.entries(receipt.sha256))if(hash(file)!==sha)throw Error('annotation freeze mismatch');
const rows=fs.readFileSync('raw-'+name+'.jsonl','utf8').trim().split('\n').map(JSON.parse);const out=[];
for(const r of rows){const p={id:r.id};for(const [k,fn]of Object.entries({T131:t131,T280:t280,T292:t292})){p[k]=fn(r.text);if(p[k].join('')!==r.text)throw Error('roundtrip')}
out.push(p)}
fs.writeFileSync('pred-'+name+'-private.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log('predicted supplemental raw',rows.length);
