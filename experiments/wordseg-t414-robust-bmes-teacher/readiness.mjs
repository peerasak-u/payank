import fs from 'node:fs';import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),Mbuf=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(Mbuf.buffer,Mbuf.byteOffset,Mbuf.length/4),F=fs.readFileSync(P+'folds-private.u8');
const native=createModel({scale:.01432486979788792,bias:0,threshold:-.3},new Int8Array(1<<20)),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,hashCert=(tag,r)=>crypto.createHash('sha256').update(tag+String(r)).digest().readBigUInt64BE(0)%5n===0n,cert=r=>hashCert('T414-cert:',r),old=r=>hashCert('T413-cert:',r);
const stats=()=>({rows:0,originalKnown:0,known:0,legal:0,units:0,fullyKnown:[0,0,0,0],internalTags:[0,0,0,0],tagRoots:[new Set(),new Set(),new Set(),new Set()],partial:0,unknown:0,blockedGold:0,fixedEdgeConflict:0,unsafeLegal:0,removedKnown:0,roots:new Set()});
const all=stats(),byFold=[0,1,2].map(stats),fit=[0,1,2].map(stats),bySource={},data=[0,1,2].map(()=>({fit:[],cert:[]})),groups=new Map();
const mask=0x3ffff;
function salt(v,ns){let k=(v^Math.imul(ns,0x9e3779b9))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&mask}
function cutset(a){let n=0,s=new Set([0]);for(const t of a){n+=t.length;s.add(n)}return s}
let global=0,checks=0,nativeChecks=0;
const writers=[0,1,2].map(j=>fs.openSync('source'+j+'-runs-private.u32','w'));
let runCounts=[0,0,0],trainObserved=[0,0,0],fitBuffers=[[],[],[]];const metas=[[],[],[]],excluded=[0,0,0];
const flush=j=>{const a=new Uint32Array(fitBuffers[j]);fs.writeSync(writers[j],Buffer.from(a.buffer));fitBuffers[j]=[];};
for(let i=0;i<rows.length;i++){
 const r=rows[i],j=fold[i],isOld=old(roots[i]),isCert=!isOld&&cert(roots[i]),source=r.contextSource||r.priorSource||r.source||'unknown';
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row integrity');
 const prior=groups.get(roots[i]);if(prior!==undefined&&prior!==j)throw Error('root fold leakage');groups.set(roots[i],j);
 if(isOld)excluded[j]++;else data[j][isCert?'cert':'fit'].push(i);
 const active=[all,byFold[j],bySource[source]??=stats(),...(isCert||isOld)?[]:[fit[j]]];
 for(const a of active){a.rows++;a.roots.add(roots[i])}
 const sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),S=cutset(r.tokens),L=cutset(r.longTokens),safe=new Set([...seg.segment(r.text)].map(x=>x.index));
 const start=global;const gold=[];let pos=0;for(const t of r.tokens){let a=pos;pos+=t.length;if(t.trim())gold.push({a,b:pos,t});}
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
  if(!isCert&&!isOld&&known){
   const gm=new Map(gaps.map(x=>[x.at,x]));let short=false,long=false,qualified=0;
   function trustedCut(at){if(at===run.start||at===run.end)return S.has(at)&&!sm.has(at);const x=gm.get(at);return x?.known&&x.label===1;}
   for(const v of gold){if(v.a<run.start||v.b>run.end||!trustedCut(v.a)||!trustedCut(v.b))continue;let ok=true;for(const x of gaps)if(v.a<x.at&&x.at<v.b&&(!x.known||x.label!==0)){ok=false;break;}if(!ok)continue;qualified++;if(v.t.length<=3)short=true;if(v.t.length>=7&&thai.test(v.t))long=true;}
   metas[j].push({source,length:gaps.length+1<=4?0:gaps.length+1<=12?1:2,geometry:2*Number(short)+Number(long),root:roots[i],known,partiallyObserved:known!==gaps.length,qualified});
   runCounts[j]++;trainObserved[j]+=known;
   const out=fitBuffers[j];out.push(gaps.length+1,known,...gaps.map(x=>x.known?x.label:2));
   for(let k=0;k<d.length-1;k++){
    const a=d[k],b=d[k+1],f=[...(a.feat?a.feat.map(v=>salt(v,0x4131)):[salt(0x4133,0x4131)]),...(b.feat?b.feat.map(v=>salt(v,0x4132)):[salt(0x4134,0x4132)])];
    out.push(f.length,...f);
   }
   if(out.length>1000000)flush(j);
  }
 }
 if(global-start!==RN[i])throw Error('row matrix count');
}
for(let j=0;j<3;j++){flush(j);fs.closeSync(writers[j])}
if(global!==324916||checks!==324916)throw Error('matrix full replay');
const pub=q=>({...q,roots:q.roots.size,tagRoots:q.tagRoots.map(x=>x.size),retention:q.known/q.originalKnown});
const certPools=[],distinct=new Set();
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 for(const i of held)distinct.add(i);
 for(const j of rest){
  let oov=0;const trainRoots=new Set(data[j].fit.map(i=>roots[i])),raw=data[j].fit.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache=new Map();
  for(const i of held){if(trainRoots.has(roots[i])||fold[i]===k)throw Error('certificate leak');for(const t of rows[i].tokens)if(t.length>=7&&thai.test(t)){const n=t.normalize('NFC');if(!cache.has(n))cache.set(n,!raw.includes(n));oov+=+cache.get(n)}}
  certPools.push({outer:k,source:j,strictRows:held.length,strictRoots:new Set(held.map(i=>roots[i])).size,longRawOOV:oov,pass:held.length>=200&&oov>=100});
 }
}
const a=pub(all),f=byFold.map(pub),q=fit.map(pub);
const groupSupport=metas.map((arr,j)=>{
 const support=(keys)=>{const m=new Map();arr.forEach((r,i)=>{const k=keys[i],a=m.get(k)||{key:k,runs:0,known:0,partiallyObserved:0,qualifiedSpans:0,rootCounts:new Map()};a.runs++;a.known+=r.known;a.partiallyObserved+=Number(r.partiallyObserved);a.qualifiedSpans+=r.qualified;a.rootCounts.set(r.root,(a.rootCounts.get(r.root)||0)+1);m.set(k,a)});return [...m.values()].map(({rootCounts,...a})=>({...a,roots:rootCounts.size,maxRootShare:Math.max(...rootCounts.values())/a.runs,supported:a.runs>=200&&rootCounts.size>=100}));};
 const sourceRaw=support(arr.map(r=>r.source)),eligible=new Set(sourceRaw.filter(x=>x.supported).map(x=>x.key));
 // use numeric group IDs; sentinel OTHER cannot collide with source labels
 const sorted=[...eligible].sort(),sourceIds=new Map(sorted.map((v,i)=>[v,i]));
 const ids=arr.map(r=>[sourceIds.get(r.source)??sorted.length,r.length,r.geometry]);
 const axes=[0,1,2].map(a=>support(ids.map(x=>x[a])));
 const neutral=axes[0].filter(x=>!x.supported).map(x=>x.key);
 if(neutral.some(k=>k!==sorted.length))throw Error('unexpected unsupported source group');
 const pass=axes[0].filter(x=>x.supported).length>=2&&axes[1].length===3&&axes[1].every(x=>x.supported)&&axes[2].length===4&&axes[2].every(x=>x.supported)&&axes.flat().filter(x=>x.supported).every(x=>x.maxRootShare<=.1);
 fs.writeFileSync('source'+j+'-groups-private.u32',Buffer.from(new Uint32Array(ids.flat()).buffer));
 fs.writeFileSync('source'+j+'-group-config-private.json',JSON.stringify({axisGroups:axes.map(a=>a.map(x=>({id:x.key,supported:x.supported,runs:x.runs}))),neutral}));
 return {source:j,axes,pass};
});
const oldRoots=new Set(roots.filter(old));
const fitRoots=new Set(data.flatMap(d=>d.fit.map(i=>roots[i]))),certRoots=new Set(data.flatMap(d=>d.cert.map(i=>roots[i])));
if([...fitRoots,...certRoots].some(r=>oldRoots.has(r))||[...fitRoots].some(r=>certRoots.has(r)))throw Error('old/new leakage');
const ready={matrixExact:checks===324916,nativeLegalPositionsChecked:nativeChecks,full:a,folds:f,sourceFit:q,sourceAggregate:Object.values(bySource).map(pub),certPools,certificateDistinctStrictRows:distinct.size,runCounts,trainObserved,groupSupport,oldCertExcludedRows:excluded,oldCertRoots:oldRoots.size,fitRoots:fitRoots.size,certRoots:certRoots.size,rootDisjoint:true,checks:{overall:a.retention>=.98,foldRetention:f.every(x=>x.retention>=.90),internalSupport:q.every(x=>x.known>=20000&&x.internalTags.every(n=>n>=1000)&&x.tagRoots.every(n=>n>=200)),certSupport:distinct.size>=1000&&certPools.every(x=>x.pass),groupSupport:groupSupport.every(x=>x.pass)}};
ready.pass=Object.values(ready.checks).every(Boolean);
fs.writeFileSync('readiness-aggregate.json',JSON.stringify(ready,null,2)+'\n');
fs.writeFileSync('cert-split-private.json',JSON.stringify(data)+'\n');
console.log(JSON.stringify({full:a,folds:f,sourceFit:q,certPools,distinct:distinct.size,groupSupport,checks:ready.checks,pass:ready.pass},null,2));
