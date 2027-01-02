import fs from 'node:fs';
import crypto from 'node:crypto';
import {tokenize} from '../package/runtime.mjs';
const root='../../official-eval-only/';
const manifest='../model-manifest.json';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(sha(fs.readFileSync(manifest))!=='5678b1bb7a100e9856fef014e741c3c377f414e69293bbf9d66741ae7532702e')throw Error('wrong frozen manifest');
for(const f of JSON.parse(fs.readFileSync(manifest)).files){const b=fs.readFileSync('../package/'+f.path);if(b.length!==f.bytes||sha(b)!==f.sha256)throw Error('package mismatch')}
const checks=JSON.parse(fs.readFileSync(root+'checksums.json'));
const sets={tud:363,pud:1000,ws160:160,vistec:10000,bestdd:13072,orchidndd:1747,khm:13731};
for(const [set,n] of Object.entries(sets)){
 const buf=fs.readFileSync(root+'data/'+set+'.jsonl');
 if(sha(buf)!==checks[set+'.jsonl'])throw Error('wrong benchmark data '+set);
 const rows=buf.toString('utf8').trimEnd().split('\n').map(JSON.parse);
 if(rows.length!==n)throw Error('wrong row count '+set);
 const result=[];
 for(const {id,text}of rows){const tokens=tokenize(text); if(tokens.join('')!==text)throw Error('roundtrip error '+set);result.push(JSON.stringify({id,tokens}));}
 fs.writeFileSync(set+'.pred-private.jsonl',result.join('\n')+'\n',{flag:'wx'});
 console.log(set,n,'complete');
}
