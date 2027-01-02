import fs from 'node:fs';import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const P='../rebuild/',lines=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n'),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),Mbuf=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(Mbuf.buffer,Mbuf.byteOffset,Mbuf.length/4),F=fs.readFileSync(P+'folds-private.u8');
const native=createModel({scale:.01432486979788792,bias:0,threshold:-.3},new Int8Array(1<<20)),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,cert=r=>crypto.createHash('sha256').update('T417-cert:'+String(r)).digest().readBigUInt64BE(0)%3n===0n;
const ready=JSON.parse(fs.readFileSync('readiness-aggregate.json')),data=JSON.parse(fs.readFileSync('cert-split-private.json'));if(!ready.pass)throw Error('readiness');const fitSet=new Set(data.flatMap(x=>x.fit)),rootSet=new Set(data.flatMap(x=>x.fit.map(i=>roots[i]))),certRoots=new Set(data.flatMap(x=>x.cert.map(i=>roots[i])));if([...rootSet].some(x=>certRoots.has(x))||rootSet.size!==ready.fitRoots)throw Error('roots');
const rows=lines.map((s,i)=>fitSet.has(i)?JSON.parse(s):null),marks=fs.readFileSync('../T277-long-gradient-oof/marks-private.u8'),bins=[[],[],[]],matrices=[[],[],[]],marksOut=[[],[],[]],rowInfo=[],runCounts=[0,0,0],observed=[0,0,0];
const stats=()=>({rows:0,originalKnown:0,known:0,legal:0,units:0,fullyKnown:[0,0,0,0],internalTags:[0,0,0,0],tagRoots:[new Set(),new Set(),new Set(),new Set()],partial:0,unknown:0,blockedGold:0,fixedEdgeConflict:0,unsafeLegal:0,removedKnown:0,roots:new Set()});
const fit=[0,1,2].map(stats);
const mask=0x3ffff;
function salt(v,ns){let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&mask}
function cutset(a){let n=0,s=new Set([0]);for(const t of a){n+=t.length;s.add(n)}return s}
let global=0,checks=0,nativeChecks=0;
for(let i=0;i<rows.length;i++){
 const j=fold[i];if(!fitSet.has(i)){global+=RN[i];continue;}const r=rows[i];if(!data[j].fit.includes(i)||r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('fit row');const active=[fit[j]];fit[j].rows++;fit[j].roots.add(roots[i]);
 const sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),S=cutset(r.tokens),L=cutset(r.longTokens),safe=new Set([...seg.segment(r.text)].map(x=>x.index));
 const start=global;
 for(const run of runs(r.text))if(run.thai){
  const z=native.boundary(run.text),gaps=[],off=run.start;let nativeRunCount=0,unsafeKnown=0;
  for(const {t,f} of features(run.text)){
   const at=off+t,orig=!sm.has(at);
   if(!Number.isFinite(z[t]))throw Error('native legal mismatch');nativeChecks++;nativeRunCount++;
   if(orig){if(F[global]!==j||M[global*43]!==+S.has(at)||M[global*43+1]!==+L.has(at))throw Error('matrix label');for(let k=0;k<41;k++)if(M[global*43+2+k]!==f[k])throw Error('matrix features');matrices[j].push(...M.slice(global*43,(global+1)*43));marksOut[j].push(marks[global]);global++;checks++}
   const egc=safe.has(at)&&!/[เแโใไ]/u.test(r.text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(r.text[at]);
   for(const a of active){a.legal++;a.originalKnown+=+orig;a.unsafeLegal+=+!egc}
   if(!egc){unsafeKnown+=+orig;continue;}gaps.push({at,t,orig,known:orig,feat:f.slice(0,31),label:+S.has(at)});
  }
  if(z.filter(Number.isFinite).length!==nativeRunCount)throw Error('legal count mismatch');
  // Native fixed edges must cut; a blocked gold cut contaminates both incident observed states.
  const edges=[run.start,...gaps.map(x=>x.at),run.end],byAt=new Set(edges);
  for(const p of S)if(p>run.start&&p<run.end&&!sm.has(p)&&!byAt.has(p)){
   for(const a of active)a.blockedGold++;
   let k=0;while(k+1<edges.length&&edges[k+1]<p)k++;
   if(k>0)gaps[k-1].known=false;if(k<gaps.length)gaps[k].known=false;
  }
  if(!S.has(run.start)&&!sm.has(run.start)){for(const a of active)a.fixedEdgeConflict++;if(gaps.length)gaps[0].known=false}
  if(!S.has(run.end)&&!sm.has(run.end)){for(const a of active)a.fixedEdgeConflict++;if(gaps.length)gaps.at(-1).known=false}
  const known=gaps.filter(x=>x.known).length;
  for(const a of active){a.known+=known;a.removedKnown+=unsafeKnown+gaps.filter(x=>x.orig&&!x.known).length;a.units+=edges.length-1}
  const d=[{known:true,label:1,feat:null},...gaps,{known:true,label:1,feat:null}];
  for(let k=0;k<d.length-1;k++){
   const a=d[k],b=d[k+1];if(a.known&&b.known){
    const t=2*a.label+b.label;
    for(const q of active){q.fullyKnown[t]++;if(k>0&&k<d.length-2){q.internalTags[t]++;q.tagRoots[t].add(roots[i])}}
   }else for(const q of active){if(a.known||b.known)q.partial++;else q.unknown++}
  }

 if(known){const out=[gaps.length+1,known,...gaps.map(x=>x.known?x.label:2)];for(let k=0;k<d.length-1;k++){const a=d[k],b=d[k+1],f=[...(a.feat?a.feat.map(v=>salt(v,0x4131)):[salt(0x4133,0x4131)]),...(b.feat?b.feat.map(v=>salt(v,0x4132)):[salt(0x4134,0x4132)])];out.push(f.length,...f);}for(const x of out)bins[j].push(x);runCounts[j]++;observed[j]+=known;}


 }
 if(global-start!==RN[i])throw Error('row matrix count');rowInfo.push({i,fold:j,count:RN[i]});
}
if(global!==324916||checks!==rowInfo.reduce((n,r)=>n+r.count,0))throw Error('matrix positions');
for(let j=0;j<3;j++){if(observed[j]!==ready.sourceFit[j].known||fit[j].rows!==ready.sourceFit[j].rows||fit[j].roots.size!==ready.sourceFit[j].roots||fit[j].internalTags.some((x,k)=>x!==ready.sourceFit[j].internalTags[k]))throw Error('readiness mismatch');fs.writeFileSync('source'+j+'-runs-private.u32',Buffer.from(new Uint32Array(bins[j]).buffer),{flag:'wx'});fs.writeFileSync('source'+j+'-matrix-private.u32',Buffer.from(new Uint32Array(matrices[j]).buffer),{flag:'wx'});fs.writeFileSync('source'+j+'-marks-private.u8',Buffer.from(marksOut[j]),{flag:'wx'});}
fs.writeFileSync('source-fit-rows-private.json',JSON.stringify(rowInfo),{flag:'wx'});
fs.writeFileSync('prepare-aggregate.json',JSON.stringify({pass:true,fitOnly:true,rows:rowInfo.length,known:observed,runs:runCounts,matrixCounts:matrices.map(x=>x.length/43),matrixParity:true,certRowsParsed:0},null,2)+'\n',{flag:'wx'});
