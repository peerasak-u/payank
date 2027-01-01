import fs from 'node:fs';import crypto from'node:crypto';import{unpackWeights}from'./unpack.mjs';
const a=JSON.parse(fs.readFileSync('pack-aggregate.json'));
for(const[k,v]of Object.entries(a.models)){
 const b=unpackWeights(fs.readFileSync('packed/'+k+'/weights.rans'));if(crypto.createHash('sha256').update(b).digest('hex')!==v.weightSha256)throw Error(k);
 v.verifiedWeightParity=true;console.log(k,v.packedPackageBytes)
}
fs.writeFileSync('pack-aggregate.json',JSON.stringify(a,null,2)+'\n');
