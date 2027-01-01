import fs from'node:fs';import readline from'node:readline';import crypto from'node:crypto';import {pathToFileURL}from'node:url';import path from'node:path';
const R=process.env.PAYANK_WORKDIR||process.cwd(),P=process.cwd();
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const stage='packed';const {abstract}=await import('./abstract.mjs');const {syllableFeatures}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');const h=(v,ns)=>{let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&((1<<20)-1)};
const fit=JSON.parse(fs.readFileSync('frozen-fit.json')),matrix=fs.readFileSync('features-private.u32');
const mods=[];for(const id of (stage==='budget'?(process.argv[3]?[process.argv[3]]:[JSON.parse(fs.readFileSync('budget-aggregate.json')).bestWithinBudget.id]):Array.from(new Set([...fit.selected,fit.bestWithin67725Bytes,fit.best])))){const variant='dropPairs',d=P+'/'+(stage==='teacher'?'teacher-final':stage==='student'?'final':stage==='packed'?'trimmed':'budget-packages')+'/'+id;const mod=await import(pathToFileURL(d+'/base/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(d+'/result.json'));let weights;if(stage==='packed'||stage==='budget'){const {unpackWeights}=await import(pathToFileURL(d+'/unpack.mjs'));weights=unpackWeights(fs.readFileSync(d+'/weights.rans'))}else weights=fs.readFileSync(d+'/weights.bin'); const view=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=stage==='teacher'?i=>view.getFloat32(i*4,true):i=>view.getInt8((view.getUint8(4+(i>>>2))>>>((i&3)*2))&3);mods.push({id,boundary:mod.createModel(cfg,weights).boundary,cfg,keep:Array.from({length:35},(_,i)=>i),w,checked:0,maxAbs:0,exact:0})}
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};
let rowCount=0,positionsChecked=0,matrixChecked=0,offset=0;
for await(const line of readline.createInterface({input:fs.createReadStream('../payank-t103-long-lexical-growth/clean-train-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('nontrain');
 if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');rowCount++;
 const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 for(const q of runs(r.text)){if(!q.thai)continue;const bounds=mods.map(m=>m.boundary(q.text)),{sy}=syllableFeatures(q.text);let si=0;for(const{t,f}of features(q.text)){const at=q.start+t;positionsChecked++;while(sy[si].end<=t)si++;const vals=abstract(q.text,t,t-sy[si].start,sy,si);vals.forEach((v,j)=>f[31+j]=h(v,31+j));
 if(!sm.has(at)&&!lm.has(at)){
  if(matrix.readUInt32LE(offset)!==+s.has(at)||matrix.readUInt32LE(offset+4)!==+l.has(at))throw Error('trusted label mismatch');
  for(let j=0;j<41;j++)if(matrix.readUInt32LE(offset+(j+2)*4)!==f[j])throw Error('trusted feature mismatch');offset+=43*4;matrixChecked++;
 }
 for(let k=0;k<mods.length;k++){const m=mods[k];let sum=0;for(const j of m.keep)sum+=m.w(f[j]&((1<<18)-1));const expected=Math.fround(sum*m.cfg.scale+m.cfg.bias),actual=bounds[k][t];m.checked++;const err=Math.abs(actual-expected);m.maxAbs=Math.max(m.maxAbs,err);if(actual===expected)m.exact++;else throw Error('score mismatch '+m.id+' '+err)}
 }}
}
if(offset!==matrix.length||matrixChecked!==291820)throw Error('trusted matrix length');
const o={scope:'All v11 own training rows, all legal positions (including masked diagnostic positions); independent raw feature extractor and static runtime weighted sums, same Float32 output; exact new matrix check for 41 stored columns (35 active) and 2 labels. No held/official.',rows:rowCount,legalRawPositions:positionsChecked,trustedMatrixPositions:matrixChecked,matrixSha256:crypto.createHash('sha256').update(matrix).digest('hex'),models:Object.fromEntries(mods.map(m=>[m.id,{checked:m.checked,exact:m.exact,maxAbs:m.maxAbs,features:m.keep.length}]))};fs.writeFileSync(stage+(process.argv[3]?'-'+process.argv[3]:'')+'-parity-aggregate.json',JSON.stringify(o,null,2)+'\n');console.log(o)
