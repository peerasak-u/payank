import fs from'node:fs';import readline from'node:readline';import crypto from'node:crypto';import{abstract}from'./abstract.mjs';
const R=process.env.PAYANK_WORKDIR||process.cwd();
const{runs,syllableFeatures}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const original=fs.readFileSync('../payank-t114-granularity-ablation/trusted-features-private.u32'),newMatrix=Buffer.from(original);
const h=(v,ns)=>{let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&((1<<20)-1)};
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};
let rowCount=0,positionsChecked=0,matrixChecked=0,offset=0;const unique=Array.from({length:4},()=>new Set);
for await(const line of readline.createInterface({input:fs.createReadStream('../payank-t103-long-lexical-growth/clean-train-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('not existing train row');rowCount++;
 const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 for(const q of runs(r.text)){if(!q.thai)continue; const{sy}=syllableFeatures(q.text);let i=0;
 for(const{t,f}of features(q.text)){const at=q.start+t;positionsChecked++;while(sy[i].end<=t)i++;const p=t-sy[i].start;const values=abstract(q.text,t,p,sy,i).map((v,j)=>h(v,31+j));
 if(!sm.has(at)&&!lm.has(at)){
  if(original.readUInt32LE(offset)!==+s.has(at)||original.readUInt32LE(offset+4)!==+l.has(at))throw Error('trusted label mismatch');
  for(let j=0;j<41;j++)if(original.readUInt32LE(offset+(j+2)*4)!==f[j])throw Error('trusted feature mismatch');
  values.forEach((v,j)=>{newMatrix.writeUInt32LE(v,offset+(33+j)*4);unique[j].add(v)});
  offset+=43*4;matrixChecked++;
 }
 }}
}
if(offset!==original.length||matrixChecked!==291820)throw Error('trusted matrix length');fs.writeFileSync('features-private.u32',newMatrix);
fs.writeFileSync('matrix-aggregate.json',JSON.stringify({rows:rowCount,rawLegalPositions:positionsChecked,trustedPositions:matrixChecked,originalSHA256:crypto.createHash('sha256').update(original).digest('hex'),newSHA256:crypto.createHash('sha256').update(newMatrix).digest('hex'),distinctNewFeatures:unique.map(v=>v.size)},null,2)+'\n');
