import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';import {unpackWeights} from '../T292-balanced-span-full/unpack8.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),out={};
for(const [tag,inf] of Object.entries(JSON.parse(fs.readFileSync('pack-aggregate.json')))){
 const k=Number(tag.match(/-f(\d)-/)[1]),raw=fs.readFileSync(tag+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),direct=Int8Array.from(raw.subarray(8),i=>lev[i]),cfg=JSON.parse(fs.readFileSync('packages/'+tag+'/result.json')),p=unpackWeights(new Uint8Array(fs.readFileSync('packages/'+tag+'/weights.rans'))),a=createModel(cfg,direct),b=createModel(cfg,p);
 let n=0;for(let i=0;i<rows.length;i++)if(fold[i]===k){const x=rows[i].text,t=a.tokenize(x),u=b.tokenize(x);if(t.join('')!==x||JSON.stringify(t)!==JSON.stringify(u))throw Error('parity');n++}
 out[tag]={heldTrainSourceRows:n,packageBytes:inf.bytes,exactTokens:true};
}
fs.writeFileSync('parity-token-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
