import fs from'node:fs';import readline from'node:readline';import crypto from'node:crypto';import{pathToFileURL}from'node:url';import path from'node:path';
const P=process.cwd(),R=process.env.PAYANK_WORKDIR||process.cwd();const{runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const cfg=JSON.parse(fs.readFileSync('feature-config.json')).arms,fit=JSON.parse(fs.readFileSync('budget-aggregate.json')),raw=fs.readFileSync('../payank-t114-granularity-ablation/trusted-features-private.u32');
const mats=Object.fromEntries(Object.keys(cfg).map(a=>[a,fs.readFileSync(a+'-features-private.u32')]));
const ind=(f,j,c)=>j<21?(f&((1<<c.structural)-1)):((f&((1<<c.literal)-1))+c.offset);
const mods=[];for(const variant of Object.keys(cfg)){const a=fit.all.filter(q=>q.id.startsWith(variant+'-')).find(q=>q.withinT117Budget)||fit.all.find(q=>q.id.startsWith(variant+'-'));const d=P+'/budget-packages/'+a.id;
 const mod=await import(pathToFileURL(d+'/base/runtime.mjs')),{unpackWeights}=await import(pathToFileURL(d+'/unpack.mjs')),wbytes=unpackWeights(fs.readFileSync(d+'/weights.rans'));if(crypto.createHash('sha256').update(wbytes).digest('hex')!==a.weightSha256)throw Error('decode sha');const model=JSON.parse(fs.readFileSync(d+'/result.json')),v=new DataView(wbytes.buffer,wbytes.byteOffset,wbytes.byteLength),c=cfg[variant];if(wbytes.length!==4+c.H/4+1)throw Error('length');mods.push({variant,id:a.id,c,model,boundary:mod.createModel(model,wbytes).boundary,w:i=>v.getInt8((v.getUint8(4+(i>>>2))>>>((i&3)*2))&3),checked:0,exact:0})}
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};let rows=0,legalRaw=0,offset=0,trusted=0;
for await(const line of readline.createInterface({input:fs.createReadStream('../payank-t103-long-lexical-growth/clean-train-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row');rows++;
 const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 for(const q of runs(r.text)){if(!q.thai)continue;const bounds=mods.map(m=>m.boundary(q.text));for(const{t,f}of features(q.text)){
  const at=q.start+t;legalRaw++;
  if(!sm.has(at)&&!lm.has(at)){
   if(raw.readUInt32LE(offset)!==+s.has(at)||raw.readUInt32LE(offset+4)!==+l.has(at))throw Error('label');
   for(let j=0;j<41;j++)if(raw.readUInt32LE(offset+(j+2)*4)!==f[j])throw Error('raw mismatch');
   for(const[k,m]of Object.entries(mats)){
    if(m.readUInt32LE(offset)!==+s.has(at)||m.readUInt32LE(offset+4)!==+l.has(at))throw Error('mapped label');
    for(let j=0;j<41;j++)if(m.readUInt32LE(offset+(j+2)*4)!==ind(f[j],j,cfg[k]))throw Error('map mismatch '+k+' '+j);
   }offset+=43*4;trusted++;
  }
  for(let k=0;k<mods.length;k++){const m=mods[k];let sum=0;for(let j=0;j<41;j++){const a=ind(f[j],j,m.c);if(a<0||a>=m.c.H)throw Error('bound');sum+=m.w(a)}const e=Math.fround(sum*m.model.scale+m.model.bias),a=bounds[k][t];m.checked++;if(a!==e)throw Error('runtime weighted sum mismatch '+m.id);m.exact++}
 }}
}
if(offset!==raw.length||trusted!==291820)throw Error('trusted count');
const o={scope:'Raw v11 train only, all legal positions inc masked: independent raw extractor vs trusted matrix and every mapped matrix, 41 contribution sums vs compiled runtime for fit frozen size-selected packages. No held/official.',rows,legalRaw,trusted,positionsAll41:true,models:Object.fromEntries(mods.map(m=>[m.id,{checked:m.checked,exact:m.exact,coefficients:m.c.H}]))};
fs.writeFileSync('parity-aggregate.json',JSON.stringify(o,null,2)+'\n');console.log(o)
