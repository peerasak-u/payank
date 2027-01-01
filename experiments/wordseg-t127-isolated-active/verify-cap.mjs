import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';import{unpackWeights}from'./unpack.mjs';
const P=process.cwd(),cap=69034,fit=JSON.parse(fs.readFileSync('frozen-fit.json')),pack=JSON.parse(fs.readFileSync('pack-aggregate.json')),trim=JSON.parse(fs.readFileSync('trim-aggregate.json')),refs=JSON.parse(fs.readFileSync('reference-fit.json'));
const manifest=d=>Object.fromEntries(fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile()).sort().map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+f)).digest('hex')]));
let arms=[];
for(const a of fit.arms){
 const k=a.id,d='trimmed/'+k,b=unpackWeights(fs.readFileSync(d+'/weights.rans')),raw=fs.readFileSync('final/'+k+'/weights.bin');
 if(!Buffer.from(b).equals(raw))throw Error('weight parity '+k);
 const packedBytes=trim.models[k].trimmedPackageBytes;
 arms.push({id:k,policy:k.split('-')[0],mode:k.split('-')[1],threshold:a.threshold,objective:a.objective,old:a.scores.old.objective,fresh:a.fresh,T109:a.scores.T109.objective,rawBytes:a.rawBytes,packedBytes,underCap:packedBytes<=cap,weightSha256:crypto.createHash('sha256').update(raw).digest('hex'),files:manifest(d)});
}
const bestBy=(arr)=>arr.slice().sort((a,b)=>b.objective-a.objective||a.packedBytes-b.packedBytes||a.id.localeCompare(b.id))[0]??null;
let capByPolicy={},capByPolicyMode={},bestByPolicy={};
for(const p of ['hardS','soft85']){
 const sub=arms.filter(a=>a.policy===p);bestByPolicy[p]=bestBy(sub);capByPolicy[p]=bestBy(sub.filter(a=>a.underCap));
 for(const m of ['teacher','mix'])capByPolicyMode[p+'-'+m]=bestBy(sub.filter(a=>a.underCap&&a.mode===m));
}
const bestCap=bestBy(arms.filter(a=>a.underCap));
const out={scope:'T127 isolated active versus frozen T117/T122 reference. Fit-only: identical T122 b18 8ep hardS/soft85 recipe; evaluate both criteria trusted, fixed threshold grid, lossless rANS+conservative trim all fit-calibrated checkpoints before enforcing exact byte cap. No held/official scores. Cap applied to full package byte size; all decoded weights byte-identical.',cap,arms,bestCap,capByPolicy,capByPolicyMode,bestByPolicy,references:refs.arms};
fs.writeFileSync('cap-frozen-fit.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({bestCap,capByPolicy,bestByPolicy},null,2));
