import fs from'node:fs';import crypto from'node:crypto';import{unpackWeights}from'./unpack.mjs';
const p=JSON.parse(fs.readFileSync('pack-aggregate.json'));
for(const[id,v]of Object.entries(p.models)){const b=unpackWeights(fs.readFileSync('packed/'+id+'/weights.rans'));const hash=crypto.createHash('sha256').update(b).digest('hex');if(hash!==v.weightSha256)throw Error(id+' weight parity');v.roundtripSha256Verified=true;}
fs.writeFileSync('pack-aggregate.json',JSON.stringify(p,null,2)+'\n');console.log(Object.fromEntries(Object.entries(p.models).map(([k,v])=>[k,v.packedPackageBytes])));
