import fs from'node:fs';import readline from'node:readline';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const src='../payank-t121-active-growth/clean-train-private.jsonl';
const prior=fs.readFileSync('../payank-t122-active-distill/trusted-features-private.u32');
const keys=[],idMap=new Map,counts=[],positive=[],a=[];let k=0;
for await(const line of readline.createInterface({input:fs.createReadStream(src),crlfDelay:Infinity})){
 if(!line.trim())continue;let r=JSON.parse(line);if(r.partition!=='train')throw Error('not train');
 const fam=r.family?((r.contextSource||r.source)+':'+r.family):'row:'+String(r.id);const fold=parseInt(crypto.createHash('sha256').update('T168:'+fam).digest('hex').slice(0,8),16)%3;const key=String(fold);let id=fold;
 if(counts[id]===undefined){keys[id]=key;counts[id]=0;positive[id]=0}
 let offset=0,s=new Set;for(const t of r.tokens){offset+=t.length;s.add(offset)}
 const mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const q of runs(r.text))if(q.thai)for(const{t,f}of features(q.text)){
  const at=q.start+t;if(mask.has(at))continue;
  const p=+s.has(at);if(prior.readUInt32LE(k*172)!==p)throw Error('label mismatch');
  for(let i=0;i<41;i++)if(prior.readUInt32LE(k*172+8+i*4)!==(f[i]>>>0))throw Error('feature mismatch');
  a.push(id);k++;counts[id]++;positive[id]+=p;
 }
}
if(k*172!==prior.length||keys.length>255)throw Error('matrix size');
fs.writeFileSync('folds-private.u8',Buffer.from(a));
const out={matrixSHA256:crypto.createHash('sha256').update(prior).digest('hex'),positions:k,groups:keys.map((key,i)=>({i,key,count:counts[i],positive:positive[i]}))};fs.writeFileSync('fold-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(k,keys.length);
