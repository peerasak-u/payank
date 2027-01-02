import fs from 'node:fs';import readline from 'node:readline';import {shapeSlots} from './shape.mjs';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const {features}=await import(R+'features.mjs'),{runs}=await import(R+'base/syllable-features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}return s}
const shape=new Uint16Array(F.length*20);let row=0,idx=0,parity=0;
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('nontrain/roundtrip');
 const fold=RF[row];for(const run of runs(r.text)){if(!run.thai)continue;
 const sm=new Map([...shapeSlots(run.text)].map(({t,f})=>[t,f]));
 for(const {t,f}of features(run.text)){
  const sf=sm.get(t);if(!sf||!sf.every((x,j)=>x===f[41+j]))throw Error('shape parity');parity++;
  const at=run.start+t;if(mask.has(at))continue;if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');
  for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('original literal/base parity');
  for(let j=0;j<20;j++)shape[idx*20+j]=sf[j]&2047;idx++;
 }}
 if(idx-start!==RN[row++])throw Error('row count');
}
if(idx!==F.length||idx*43!==M.length||row!==RF.length)throw Error('coverage');
fs.writeFileSync('base-shape-private.u16',Buffer.from(shape.buffer));
const S='../T314-active-source-hard/',read=p=>fs.readFileSync(S+p,'utf8').trimEnd().split('\n').map(JSON.parse),accepted=read('accepted-private.jsonl'),map=new Map(read('review-map-private.jsonl').map(r=>[r.id,r]));
const out=[[],[],[]],base=[0,1,2].map(k=>{const b=fs.readFileSync(S+'new-hard-f'+k+'-private.u32');return new Uint32Array(b.buffer,b.byteOffset,b.length/4)});
for(const r of accepted){
 const row=map.get(r.sourceID),k=r.fold;if(!row||row.fold!==k||row.at!==r.targetUTF16)throw Error('accepted identity');let match;
 for(const run of runs(row.text))if(run.thai&&row.at>=run.start&&row.at<run.end){
  const sf=[...shapeSlots(run.text)].find(x=>x.t===row.at-run.start),f=[...features(run.text)].find(x=>x.t===row.at-run.start);if(!sf||!f||!sf.f.every((x,j)=>x===f.f[41+j]))throw Error('new shape parity');match={f:f.f,sf:sf.f};
 }
 if(!match)throw Error('accepted missing');
 const j=out[k].length/20;if(base[k][j*43]!==r.shortLabel||match.f.slice(0,41).some((v,m)=>v!==base[k][j*43+2+m]))throw Error('accepted matrix mismatch');
 out[k].push(...match.sf.map(x=>x&2047));
}
for(let k=0;k<3;k++){if(out[k].length/20!==base[k].length/43)throw Error('accepted count');fs.writeFileSync('new-f'+k+'-shape-private.u16',Buffer.from(Uint16Array.from(out[k]).buffer));}
fs.writeFileSync('extract-aggregate.json',JSON.stringify({rows:row,positions:idx,shapeSlotParityAllLegal:parity*20,acceptedPerFold:out.map(x=>x.length/20),acceptedBaseAndLabelParity:true},null,2)+'\n');console.log(row,idx,parity,out.map(x=>x.length/20));
