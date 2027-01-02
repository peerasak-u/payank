import fs from 'node:fs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const rows=JSON.parse(fs.readFileSync('rows-private.json'));
const raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n');
const pack=JSON.parse(fs.readFileSync('pack-aggregate.json')),receipt={packages:0,tokenChecks:0,exact:true};
for(const name of Object.keys(pack.arms)){
 const x=fs.readFileSync(name+'.bin'),lev=new Int8Array(x.buffer,x.byteOffset,8),w=Int8Array.from(x.subarray(8),i=>lev[i]),cfg=JSON.parse(fs.readFileSync('packages/'+name+'/result.json'));
 const d=createModel(cfg,w), p=await import('./packages/'+name+'/runtime.mjs');receipt.packages++;
 for(const r of rows){const text=JSON.parse(raw[r.i]).text,a=d.tokenize(text),b=p.tokenize(text);if(a.join('')!==text||JSON.stringify(a)!==JSON.stringify(b))throw Error('package parity');receipt.tokenChecks++}
}
fs.writeFileSync('package-parity-aggregate.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});console.log(receipt);
