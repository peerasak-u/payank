import fs from 'node:fs';
import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {initialPartition} from '../T434-prepartitioned-embedded-fragment-design/partition.mjs';
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const rawAll=[],families=new Map(),reasons=new Map(),ids=new Set();
const fields=['id','pairFamily','role','familyStratum','text','shortTokens','confidence','uncertaintyPositions','qStart','qEnd','longStart','longEnd','anchorStart','anchorEnd','authorReason'].sort();
const strata=['ordinary','formal-complex','loan'];
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse);
const jsonl=(path,rows)=>fs.writeFileSync(path,rows.map(JSON.stringify).join('\n')+'\n',{flag:'wx'});
function fail(f,c){if(!reasons.has(f))reasons.set(f,new Set());reasons.get(f).add(c)}
function spanMap(ts){let at=0,m=new Map(),cuts=new Set([0]);for(const t of ts){const a=at;at+=t.length;m.set(a+':'+at,t);cuts.add(at)}return {m,cuts}}
function countOcc(t,q){let at=-1,n=0;if(!q)return 0;while((at=t.indexOf(q,at+1))!==-1)n++;return n}
function norm(x){return x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,'')}
function grams(x){const s=new Set();const u=[...x];for(let i=0;i<=u.length-5;i++)s.add(u.slice(i,i+5).join(''));return s}
function near(a,b){const x=[...a].length,y=[...b].length,r=Math.min(x,y)/Math.max(x,y);if(a===b)return true;if(r>=.6&&Math.min(x,y)>=12&&(a.includes(b)||b.includes(a)))return true;const g=grams(a),h=grams(b),n=[...g].filter(v=>h.has(v)).length,u=g.size+h.size-n,m=Math.min(g.size,h.size);return (u>0&&n/u>=.8)||(r>=.6&&m>0&&n/m>=.95);}
const rowCheckCounts={schema:0,authorUncertain:0,qGeometry:0,anchorGeometry:0,longGeometry:0,qStandaloneOverlap:0,tokenGeometry:0,range:0,anchorRole:0,fullSpan:0,qRole:0};
const safeReason=(f,c)=>{fail(f,c);rowCheckCounts[c]=(rowCheckCounts[c]||0)+1};
for(const author of ['a','b']){
 const d='../T434-prepartitioned-author-'+author,rows=read(d+'/author-private.jsonl'),raw=read(d+'/raw-private.jsonl'),rawMap=new Map(raw.map(r=>[r.id,r.text]));
 if(rows.length!==48||raw.length!==48||rawMap.size!==48||raw.some(x=>Object.keys(x).sort().join(',')!=='id,text'))throw Error('author inventory');
 for(const r of rows){
  const f=author+':'+r.pairFamily; if(ids.has(r.id)||rawMap.get(r.id)!==r.text)throw Error('row identity');ids.add(r.id);rawAll.push({id:r.id,text:r.text});
  const R={author,f,r};if(!families.has(f))families.set(f,[]);families.get(f).push(R);
  if(Object.keys(r).sort().join()!==fields.join()||!['E','S'].includes(r.role)||!strata.includes(r.familyStratum)||typeof r.authorReason!=='string'||!r.authorReason.trim()||!['high','uncertain'].includes(r.confidence)||!Array.isArray(r.uncertaintyPositions)||!Array.isArray(r.shortTokens)||r.shortTokens.some(t=>typeof t!=='string'||!t.length)||r.shortTokens.join('')!==r.text){safeReason(f,'schema');continue;}
  if(r.confidence!=='high'||r.uncertaintyPositions.length)safeReason(f,'authorUncertain');
  const text=r.text,units=[...seg.segment(text)],egs=new Set([...units.map(x=>x.index),text.length]),g=spanMap(r.shortTokens),legal=new Set(),runList=[];
  if(text.length<50||text.length>180||text!==text.normalize('NFC'))safeReason(f,'range');
  for(const run of runs(text))if(run.thai){runList.push(run);for(const {t} of features(run.text)){const at=run.start+t;if(egs.has(at)&&!/[เแโใไ]/u.test(text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(text[at]))legal.add(at);}}
  R.legalCount=legal.size;R.legalCuts=[...legal].filter(p=>g.cuts.has(p)).length;
  if([...g.cuts].some(at=>!egs.has(at)||/[เแโใไ]/u.test(text[at-1])||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(text[at]))||r.shortTokens.some(t=>/\s/u.test(t)&&!/^\s+$/u.test(t)))safeReason(f,'tokenGeometry');
  const validRange=(a,b)=>Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a>=0&&a<b&&b<=text.length&&egs.has(a)&&egs.has(b);
  const qe=validRange(r.qStart,r.qEnd),ae=validRange(r.anchorStart,r.anchorEnd),le=r.role==='E'?validRange(r.longStart,r.longEnd):r.longStart===null&&r.longEnd===null;
  if(!qe||!ae||!le){safeReason(f,'range');continue}
  const q=text.slice(r.qStart,r.qEnd),anchor=text.slice(r.anchorStart,r.anchorEnd);R.q=q;R.anchor=anchor;
  const insideRun=(a,b)=>runList.some(v=>v.start<=a&&b<=v.end);
  if(!thai.test(q)||q.length<1||q.length>3||countOcc(text,q)!==1)safeReason(f,'qStandaloneOverlap');
  if(!legal.has(r.qStart)||!legal.has(r.qEnd)||!insideRun(r.qStart,r.qEnd))safeReason(f,'qGeometry');
  if(!thai.test(anchor)||!legal.has(r.anchorStart)||!legal.has(r.anchorEnd)||!insideRun(r.anchorStart,r.anchorEnd)||g.m.get(r.anchorStart+':'+r.anchorEnd)!==anchor)safeReason(f,'anchorGeometry');
  if((r.role==='E'&&!(anchor.length>=1&&anchor.length<=3))||(r.role==='S'&&anchor.length<7)||anchor.includes(q))safeReason(f,'anchorRole');
  const qDistance=Math.max(0,r.anchorStart-r.qEnd,r.qStart-r.anchorEnd);R.anchorDistance=qDistance;
  R.leftNeighbor=units.find(x=>x.index+x.segment.length===r.qStart)?.segment;R.rightNeighbor=units.find(x=>x.index===r.qEnd)?.segment;
  if(r.role==='E'){
   const L=text.slice(r.longStart,r.longEnd);R.L=L;
   if(!thai.test(L)||L.length<7||!(r.longStart<r.qStart&&r.qEnd<r.longEnd)||!(r.anchorEnd<=r.longStart||r.anchorStart>=r.longEnd))safeReason(f,'fullSpan');
   if(g.m.get(r.longStart+':'+r.longEnd)!==L||g.cuts.has(r.qStart)||g.cuts.has(r.qEnd))safeReason(f,'qRole');
   if(!insideRun(r.longStart,r.longEnd))safeReason(f,'longGeometry');
  }else{
   R.L=anchor;
   if(g.m.get(r.qStart+':'+r.qEnd)!==q||!(r.anchorEnd<=r.qStart||r.anchorStart>=r.qEnd))safeReason(f,'qRole');
  }
 }
}
if(families.size!==48||ids.size!==96)throw Error('cohort inventory');
const qFamilies=new Map,longFamilies=new Map,authorQ=new Map,summaryRaw={a:{},b:{}};
const previousLong=new Set();let previousRows=0;
for(const author of ['a','b']){const rs=read('../T433-embedded-fragment-author-'+author+'/author-private.jsonl');if(rs.length!==48)throw Error('prior sealed author inventory');for(const r of rs){const L=r.role==='E'?r.text.slice(r.longStart,r.longEnd):r.text.slice(r.anchorStart,r.anchorEnd);if(!thai.test(L)||L.length<7)throw Error('prior sealed long identity invalid');previousLong.add(L);previousRows++;}}if(previousRows!==96)throw Error('prior full candidate inventory');
for(const [f,rs]of families){
 if(rs.length!==2||new Set(rs.map(x=>x.r.role)).size!==2||new Set(rs.map(x=>x.r.familyStratum)).size!==1){fail(f,'pairSchema');continue}
 const [a,b]=rs;const e=rs.find(x=>x.r.role==='E'),s=rs.find(x=>x.r.role==='S');if(a.q!==b.q||!a.q||!a.L||!b.L){fail(f,'pairQ');continue}
 if(a.r.text===b.r.text||e.L===s.L)fail(f,'pairDuplicate');
 const aff=summaryRaw[a.author];aff[a.r.familyStratum]=(aff[a.r.familyStratum]||0)+1;
 if(!qFamilies.has(a.q))qFamilies.set(a.q,new Set);qFamilies.get(a.q).add(f);const aq=JSON.stringify([a.author,a.q]);if(!authorQ.has(aq))authorQ.set(aq,[]);authorQ.get(aq).push(f);
 for(const z of [e.L,s.L]){if(!longFamilies.has(z))longFamilies.set(z,[]);longFamilies.get(z).push(f);if(initialPartition(z)!==a.author.toUpperCase())fail(f,'authorPartition');if(previousLong.has(z))fail(f,'priorLongIdentityReuse');}
}
for(const a of ['a','b'])if(strata.some(k=>summaryRaw[a][k]!==8))throw Error('stratum inventory');
let duplicateLongTypes=0,overusedQTypes=0;
for(const v of longFamilies.values())if(v.length>1){duplicateLongTypes++;for(const f of v)fail(f,'longDuplicate')}
for(const v of qFamilies.values())if(v.size>2){overusedQTypes++;for(const f of v)fail(f,'qDominance')}
let authorRepeatedQTypes=0;for(const v of authorQ.values())if(v.length>1){authorRepeatedQTypes++;for(const f of v)fail(f,'authorQDuplicate')}
const allRows=[...families.values()].flat(),nearPairs=[];let exactDuplicates=0;
for(let i=0;i<allRows.length;i++)for(let j=i+1;j<allRows.length;j++){
 const a=allRows[i],b=allRows[j],x=norm(a.r.text),y=norm(b.r.text);
 if(near(x,y)){if(x===y)exactDuplicates++;nearPairs.push([a.f,b.f]);fail(a.f,'rawNearDuplicate');fail(b.f,'rawNearDuplicate');}
}
const keep=[...families].filter(([f])=>!reasons.has(f)),byAuthor={a:0,b:0},byStratum=Object.fromEntries(strata.map(s=>[s,0])),q=new Set,L=new Set();let legalTotal=0,legalCuts=0,leftMatches=0,rightMatches=0,farAnchors=0;
for(const [f,rs]of keep){const [a,b]=rs;byAuthor[a.author]++;byStratum[a.r.familyStratum]++;q.add(a.q);L.add(rs.find(x=>x.r.role==='E').L);leftMatches+=+(a.leftNeighbor===b.leftNeighbor);rightMatches+=+(a.rightNeighbor===b.rightNeighbor);for(const x of rs){legalTotal+=x.legalCount;legalCuts+=x.legalCuts;farAnchors+=+(x.anchorDistance>40)}}
const gating={pairCount:keep.length>=32,strata:strata.every(s=>byStratum[s]>=8),author:byAuthor.a>=12&&byAuthor.b>=12,coarsestGroups:q.size>=28,uniqueL:L.size>=28};
const reasonCounts={};for(const rs of reasons.values())for(const c of rs)reasonCounts[c]=(reasonCounts[c]||0)+1;
const keptRows=keep.flatMap(([f,rs])=>rs.map(x=>({id:x.r.id,text:x.r.text}))).sort((a,b)=>sha('T434-raw:'+a.id).localeCompare(sha('T434-raw:'+b.id)));
const report={scope:'coordinator author-only geometry/duplicate feasibility, no external/old/held/model scoring',rawRows:96,rawPairs:48,rawByAuthorStratum:summaryRaw,rowsFlaggedByReason:rowCheckCounts,pairsQuarantined:reasons.size,pairReasonCounts:reasonCounts,duplicateLongTypes,overusedQTypes,authorRepeatedQTypes,priorSealedCandidateRows:previousRows,priorUniqueLongTypes:previousLong.size,priorLongTypeReusePairs:[...reasons.values()].filter(s=>s.has('priorLongIdentityReuse')).length,partitionFailedPairs:[...reasons.values()].filter(s=>s.has('authorPartition')).length,internalNearRowPairs:nearPairs.length,internalExactDuplicates:exactDuplicates,eligiblePairs:keep.length,eligibleRows:keptRows.length,byAuthor,byStratum,coarsestQGroups:q.size,uniqueL:L.size,legalGapsDescriptive:legalTotal,legalCutsDescriptive:legalCuts,eligibleImmediateNeighborEGCMatches:[leftMatches,rightMatches],eligibleAnchorDistanceOver40:farAnchors,gates:gating,passPreOverlap:Object.values(gating).every(Boolean),oldRawOverlapPending:Object.values(gating).every(Boolean),candidateRawCreated:Object.values(gating).every(Boolean),noNativeModelScores:true};
jsonl('all-original-raw-private.jsonl',rawAll.sort((a,b)=>sha('T434-all:'+a.id).localeCompare(sha('T434-all:'+b.id))));
if(report.passPreOverlap)jsonl('candidate-raw-private.jsonl',keptRows);
fs.writeFileSync('focus-coordinator-private.json',JSON.stringify({eligible:keep.map(([f,rs])=>({family:f,rows:rs})),quarantine:[...reasons].map(([f,s])=>({family:f,reasons:[...s]})),nearPairs})+'\n',{flag:'wx'});
fs.writeFileSync('feasibility-aggregate.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report,null,2));
