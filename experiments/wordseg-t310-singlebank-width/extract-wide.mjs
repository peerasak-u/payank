import fs from 'node:fs';import readline from 'node:readline';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const source=fs.readFileSync(R+'features.mjs','utf8');if(source.split('H=1<<20').length!==2)throw Error('width definition');
const widened=source.replace('H=1<<20','H=1<<22').replaceAll("from './base/","from '"+R+"base/");
fs.writeFileSync('features22.mjs',widened);
const {features}=await import('./features22.mjs'),{runs}=await import(R+'base/syllable-features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const fd=fs.openSync('trusted-wide-private.u32','w'),buf=new Uint32Array(4096*43);let u=0,row=0,idx=0,changed=[0,0];
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}return s}
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('nontrain/roundtrip');
 const fold=RF[row];for(const run of runs(r.text)){if(!run.thai)continue;for(const {t,f}of features(run.text)){
  const at=run.start+t;if(mask.has(at))continue;if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');
  buf[u++]=M[43*idx];buf[u++]=M[43*idx+1];
  for(let j=0;j<41;j++){if(M[43*idx+2+j]!== (f[j]&((1<<20)-1)))throw Error('low bits parity');buf[u++]=f[j];if(j<31){changed[0]+=(f[j]&(1<<20))!==0;changed[1]+=(f[j]&(1<<21))!==0;}}
  idx++;if(u===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));u=0;}
 }}
 if(idx-start!==RN[row++])throw Error('row count');
}
if(u)fs.writeSync(fd,Buffer.from(buf.buffer,0,u*4));fs.closeSync(fd);
if(idx!==F.length||idx*43!==M.length||row!==RF.length)throw Error('coverage');
fs.writeFileSync('extract-aggregate.json',JSON.stringify({rows:row,positions:idx,verifiedLow20FeatureParity:idx*41,labelsAndFoldParity:true,nonzeroHigherBitOccurrencesFirst31:changed},null,2)+'\n');console.log('wide extraction',row,idx,changed);
