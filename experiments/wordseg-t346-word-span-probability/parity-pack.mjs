import fs from 'node:fs';
import {unpackWeights} from '../T292-balanced-span-full/unpack8.mjs';
const data=JSON.parse(fs.readFileSync('pack-aggregate.json')),result={};
for(const [name,info] of Object.entries(data)){
 const raw=fs.readFileSync(name+'.bin'),levels=new Int8Array(raw.buffer,raw.byteOffset,8),q=raw.subarray(8);
 const dense=unpackWeights(new Uint8Array(fs.readFileSync('packages/'+name+'/weights.rans')));
 if(q.length!==dense.length)throw Error('length');
 for(let i=0;i<q.length;i++)if(levels[q[i]]!==dense[i])throw Error('mismatch '+name+' '+i);
 result[name]={exactWeightChecks:dense.length,packageBytes:info.bytes};
}
fs.writeFileSync('parity-aggregate.json',JSON.stringify(result,null,2)+'\n');
console.log(Object.keys(result).length,'packed checkpoints exact');
