import fs from 'node:fs';import readline from 'node:readline';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const src=fs.readFileSync(R+'features.mjs','utf8');
function once(s,a,b){if(s.split(a).length!==2)throw Error('instrument pattern '+a);return s.replace(a,b)}
let code=src.replaceAll("from './base/","from '"+R+"base/");
code=once(code,'const h=(v,ns,p=0)=>','let trace=[];const h=(v,ns,p=0)=>');
code=once(code,'return(k^(k>>>16))&(H-1)','const full=(k^(k>>>16))>>>0;trace.push([v>>>0,ns,p,full]);return full&(H-1)');
code=once(code,'const a=local[','trace=[];const a=local[');
code=once(code,'yield{t,f};','yield{t,f,trace};');
fs.writeFileSync('instrumented.mjs',code);const {features}=await import('./instrumented.mjs'),{runs}=await import(R+'base/syllable-features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),ROOTS=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const fullout=fs.openSync('full32-private.u32','w'),tupleout=fs.openSync('tuple-private.u32','w');const bufF=new Uint32Array(4096*31),bufT=new Uint32Array(4096*31);let u=0,row=0,idx=0,source=[],keys=new Map,namespace=[],fullByTuple=[];
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}return s}
function flush(){if(u){fs.writeSync(fullout,Buffer.from(bufF.buffer,0,u*4));fs.writeSync(tupleout,Buffer.from(bufT.buffer,0,u*4));u=0}}
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('nontrain/roundtrip');source.push(String(r.source||'unknown'));
 const fold=RF[row];for(const run of runs(r.text)){if(!run.thai)continue;for(const {t,f,trace}of features(run.text)){
  const at=run.start+t;if(mask.has(at))continue;if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');
  if(trace.length!==81)throw Error('trace count');for(let j=0;j<41;j++){if(M[43*idx+2+j]!== f[j]||f[j]!== (trace[j][3]&((1<<20)-1)))throw Error('exact feature parity');}
  for(let j=0;j<31;j++){const [v,ns,p,full]=trace[j];if(ns!==j)throw Error('active namespace order');const key=`${v}:${ns}:${p}`;let id=keys.get(key);if(id===undefined){id=keys.size;keys.set(key,id);namespace.push(ns);fullByTuple.push(full)}else if(fullByTuple[id]!==full)throw Error('tuple determinism');bufF[u]=full;bufT[u++]=id;if(u===bufF.length)flush();}
  idx++;
 }}
 if(idx-start!==RN[row++])throw Error('row count');
}
flush();fs.closeSync(fullout);fs.closeSync(tupleout);if(idx!==F.length||idx*43!==M.length||row!==RF.length||row!==ROOTS.length)throw Error('coverage');
fs.writeFileSync('tuple-namespace-private.u8',Buffer.from(namespace));fs.writeFileSync('tuple-full32-private.u32',Buffer.from(Uint32Array.from(fullByTuple).buffer));fs.writeFileSync('source-private.json',JSON.stringify(source));
fs.writeFileSync('extract-aggregate.json',JSON.stringify({rows:row,positions:idx,exactLegacyFeatureParity:idx*41,labelsAndFoldParity:true,rowParity:true,distinctActivePrehashTuples:keys.size},null,2)+'\n');console.log('exact replay',row,idx,keys.size);
