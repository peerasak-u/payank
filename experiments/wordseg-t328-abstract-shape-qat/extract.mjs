import fs from 'node:fs';import readline from 'node:readline';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const {features}=await import(R+'features.mjs'),{runs}=await import(R+'base/syllable-features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}return s}
const shape=new Uint32Array(F.length*20),distinct=Array.from({length:20},()=>new Set());let row=0,idx=0,legal=0;
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('nontrain/roundtrip');
 const fold=RF[row];for(const run of runs(r.text)){if(!run.thai)continue;for(const {t,f}of features(run.text)){
  legal++;if(f.length!==81)throw Error('feature count');const at=run.start+t;if(mask.has(at))continue;
  if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');
  for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('original base parity');
  for(let j=0;j<20;j++){shape[idx*20+j]=f[41+j];distinct[j].add(f[41+j])}idx++;
 }}
 if(idx-start!==RN[row++])throw Error('row count');
}
if(idx!==F.length||idx*43!==M.length||row!==RF.length)throw Error('coverage');
fs.writeFileSync('abstract20-private.u32',Buffer.from(shape.buffer));
fs.writeFileSync('extract-aggregate.json',JSON.stringify({rows:row,legalPositions:legal,trustedPositions:idx,allOriginalFirst41Parity:idx*41,labelsAndFoldOrderParity:true,abstractSlotDistinct:distinct.map(x=>x.size),abstractSlotCount:idx*20},null,2)+'\n');console.log('exact replay',row,idx,legal);
