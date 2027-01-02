import fs from 'node:fs';import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const P='../rebuild/',lines=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n'),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),Mbuf=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(Mbuf.buffer,Mbuf.byteOffset,Mbuf.length/4),F=fs.readFileSync(P+'folds-private.u8');
const native=createModel({scale:.01432486979788792,bias:0,threshold:-.3},new Int8Array(1<<20)),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,cert=r=>crypto.createHash('sha256').update('T416-cert:'+String(r)).digest().readBigUInt64BE(0)%4n===0n;
const oldPaths=['../T413-bmes-teacher/cert-split-private.json','../T414-robust-bmes-teacher/cert-split-private.json','../T415-short-anchor-posterior/cert-split-private.json'];
const oldRoots=new Set(),oldSizes=[];for(const p of oldPaths){const d=JSON.parse(fs.readFileSync(p)),r=new Set(d.flatMap(x=>x.cert.map(i=>roots[i])));if([...r].some(x=>oldRoots.has(x)))throw Error('old assigned cert overlap');oldSizes.push(r.size);for(const x of r)oldRoots.add(x)}
if(oldRoots.size!==4556||oldSizes.at(-1)!==1224)throw Error('old cert root counts');
const excluded=[0,0,0],meta=r=>Number(crypto.createHash('sha256').update('T416-meta:'+String(r)).digest().readBigUInt64BE(0)%4n);
const rows=lines.map((s,i)=>oldRoots.has(roots[i])?null:JSON.parse(s));if(rows.filter(Boolean).length!==5548)throw Error('eligible row count');
const prior=JSON.parse(fs.readFileSync('../T415-short-anchor-posterior/readiness-aggregate.json'));if(!prior.matrixExact||!prior.checks.overall||!prior.checks.foldRetention||prior.full.originalKnown!==324916)throw Error('prior full geometry receipt');
const stats=()=>({rows:0,originalKnown:0,known:0,legal:0,units:0,fullyKnown:[0,0,0,0],internalTags:[0,0,0,0],tagRoots:[new Set(),new Set(),new Set(),new Set()],partial:0,unknown:0,blockedGold:0,fixedEdgeConflict:0,unsafeLegal:0,removedKnown:0,roots:new Set()});
const all=stats(),byFold=[0,1,2].map(stats),fit=[0,1,2].map(stats),inner=Array.from({length:3},()=>Array.from({length:4},stats)),bySource={},data=[0,1,2].map(()=>({fit:[],cert:[]})),groups=new Map();
const mask=0x3ffff;
function salt(v,ns){let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&mask}
function cutset(a){let n=0,s=new Set([0]);for(const t of a){n+=t.length;s.add(n)}return s}
let global=0,checks=0,nativeChecks=0;
const writers=Array.from({length:15},(_,j)=>fs.openSync(j<3?'source'+j+'-runs-private.u32':'source'+Math.floor((j-3)/4)+'-inner'+((j-3)%4)+'-runs-private.u32','wx'));
let runCounts=Array(15).fill(0),trainObserved=Array(15).fill(0),fitBuffers=Array.from({length:15},()=>[]);
const flush=j=>{const a=new Uint32Array(fitBuffers[j]);fs.writeSync(writers[j],Buffer.from(a.buffer));fitBuffers[j]=[];};
for(let i=0;i<rows.length;i++){
 const j=fold[i],isOld=oldRoots.has(roots[i]);if(isOld){excluded[j]++;global+=RN[i];if(rows[i]!==null)throw Error('excluded old parsed');continue;}const r=rows[i],isCert=cert(roots[i]),h=meta(roots[i]),source=r.contextSource||r.priorSource||r.source||'unknown';
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row integrity');
 const prior=groups.get(roots[i]);if(prior!==undefined&&prior!==j)throw Error('root fold leakage');groups.set(roots[i],j);
 data[j][isCert?'cert':'fit'].push(i);
 const active=[all,byFold[j],bySource[source]??=stats(),...(isCert?[]:[fit[j],...inner[j].filter((_,k)=>k!==h)])];
 for(const a of active){a.rows++;a.roots.add(roots[i])}
 const sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),S=cutset(r.tokens),L=cutset(r.longTokens),safe=new Set([...seg.segment(r.text)].map(x=>x.index));
 const start=global;
 for(const run of runs(r.text))if(run.thai){
  const z=native.boundary(run.text),gaps=[],off=run.start;let nativeRunCount=0,unsafeKnown=0;
  for(const {t,f} of features(run.text)){
   const at=off+t,orig=!sm.has(at);
   if(!Number.isFinite(z[t]))throw Error('native legal mismatch');nativeChecks++;nativeRunCount++;
   if(orig){if(F[global]!==j||M[global*43]!==+S.has(at)||M[global*43+1]!==+L.has(at))throw Error('matrix label');for(let k=0;k<41;k++)if(M[global*43+2+k]!==f[k])throw Error('matrix features');global++;checks++}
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
  if(!isCert&&known){
   const out=[gaps.length+1,known,...gaps.map(x=>x.known?x.label:2)];
   for(let k=0;k<d.length-1;k++){
    const a=d[k],b=d[k+1],f=[...(a.feat?a.feat.map(v=>salt(v,0x4131)):[salt(0x4133,0x4131)]),...(b.feat?b.feat.map(v=>salt(v,0x4132)):[salt(0x4134,0x4132)])];out.push(f.length,...f);
   }
   for(const q of [j,...[0,1,2,3].filter(k=>k!==h).map(k=>3+j*4+k)]){runCounts[q]++;trainObserved[q]+=known;for(const x of out)fitBuffers[q].push(x);if(fitBuffers[q].length>1000000)flush(q);}
  }

 }
 if(global-start!==RN[i])throw Error('row matrix count');
}
for(let j=0;j<15;j++){flush(j);fs.closeSync(writers[j])}
const expectedRemaining=RN.reduce((n,v,i)=>n+(oldRoots.has(roots[i])?0:v),0);if(global!==324916||checks!==expectedRemaining)throw Error('remaining matrix exact replay');
const pub=q=>({...q,roots:q.roots.size,tagRoots:q.tagRoots.map(x=>x.size),retention:q.known/q.originalKnown});
const certPools=[],distinct=new Set();
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 for(const i of held)distinct.add(i);
 for(const j of rest){
  let oov=0,short=0;const trainRoots=new Set(data[j].fit.map(i=>roots[i])),raw=data[j].fit.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache=new Map();
  for(const i of held){if(trainRoots.has(roots[i])||fold[i]===k)throw Error('certificate leak');for(const t of rows[i].tokens)if(t.trim()&&t.length<=3)short++;else if(t.length>=7&&thai.test(t)){const n=t.normalize('NFC');if(!cache.has(n))cache.set(n,!raw.includes(n));oov+=+cache.get(n)}}
  certPools.push({outer:k,source:j,strictRows:held.length,strictRoots:new Set(held.map(i=>roots[i])).size,longRawOOV:oov,short,pass:held.length>=200&&oov>=100&&short>0});
 }
}
const fr=new Set(data.flatMap(d=>d.fit.map(i=>roots[i]))),cr=new Set(data.flatMap(d=>d.cert.map(i=>roots[i])));if([...fr,...cr].some(r=>oldRoots.has(r))||[...fr].some(r=>cr.has(r)))throw Error("root leakage");
const a=pub(all),f=byFold.map(pub),q=fit.map(pub),ii=inner.map(x=>x.map(pub));const passfit=x=>x.known>=20000&&x.internalTags.every(n=>n>=1000)&&x.tagRoots.every(n=>n>=200);
const innerCounts=data.map((v,j)=>Array.from({length:4},(_,h)=>{const held=v.fit.filter(i=>meta(roots[i])===h),source=v.fit.filter(i=>meta(roots[i])!==h),hr=new Set(held.map(i=>roots[i])),sr=new Set(source.map(i=>roots[i]));if([...hr].some(r=>sr.has(r))||sr.size!==ii[j][h].roots)throw Error('inner roots');return{heldRows:held.length,heldRoots:hr.size,fitRows:source.length,fitRoots:sr.size}}));
const ready={oldCertRoots:oldRoots.size,oldAssignedRootCounts:oldSizes,excluded,fitRoots:fr.size,certRoots:cr.size,rootDisjoint:true,remainingMatrixExact:checks===expectedRemaining,remainingMatrixPositions:checks,nativeLegalPositionsCheckedRemaining:nativeChecks,fullOriginalGeometryReceipt:{full:prior.full,folds:prior.folds,source:'T415 exact full replay before this exclusion; excluded roots not parsed/scored now'},eligibleGeometry:a,eligibleFolds:f,sourceFit:q,innerFit:ii,innerCounts,certPools,certificateDistinctStrictRows:distinct.size,runCounts,trainObserved,checks:{overall:prior.full.retention>=.98,foldRetention:prior.folds.every(x=>x.retention>=.90),internalSupport:q.every(passfit),all12InnerSupport:ii.flat().every(passfit),certSupport:distinct.size>=1000&&certPools.every(x=>x.pass)}};
ready.pass=Object.values(ready.checks).every(Boolean);
fs.writeFileSync('readiness-aggregate.json',JSON.stringify(ready,null,2)+'\n',{flag:'wx'});
fs.writeFileSync('cert-split-private.json',JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify({oldAssigned:oldSizes,oldCertRoots:oldRoots.size,fitRoots:fr.size,certRoots:cr.size,remainingPositions:checks,sourceFit:q.map(x=>({known:x.known,tags:x.internalTags,tagRoots:x.tagRoots})),innerFit:ii.map(v=>v.map(x=>({known:x.known,tags:x.internalTags,tagRoots:x.tagRoots}))),certPools,distinct:distinct.size,checks:ready.checks,pass:ready.pass},null,2));
