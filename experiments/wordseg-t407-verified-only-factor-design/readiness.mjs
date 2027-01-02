import fs from 'node:fs';
import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),idfields=['id','text','tokens','longTokens','maskPositions','shortMaskPositions','longMaskPositions','partition','reviewStatus','qualityStatus','short','long','textSha256','reviewId'].sort();
function identity(r){return sha(JSON.stringify(Object.fromEntries(idfields.map(k=>[k,r[k]??null]))))}
const R='../rebuild/',rows=read(R+'v13-private.jsonl'),folds=JSON.parse(fs.readFileSync(R+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(R+'group-roots-private.json'));
const archive=read('../T404-provenance-only/verified-provenance-supplement-private.jsonl'),fresh=read('../T406-independent-requalification/certified-provenance-supplement-private.jsonl');
const cert=JSON.parse(fs.readFileSync('../T406-independent-requalification/certification-aggregate.json'));
if(cert.coverageGate||cert.certified!==27||cert.recoveredJoint!==505||fresh.length!==27||archive.length!==7417)throw Error('conditional trigger or supplement mismatch');
const verified=new Map();
for(const [data,origin]of [[archive,'T404'],[fresh,'T406']])for(const x of data){
 const i=x.rowIndexV13,r=rows[i];
 if(verified.has(i)||!r||r.partition!=='train'||identity(r)!==x.exactAnnotationIdentitySHA256||['dual-reviewed','third-reviewed'].includes(r.qualityStatus))throw Error('provenance identity mismatch');
 verified.set(i,origin);
}
for(let i=0;i<rows.length;i++)if(['dual-reviewed','third-reviewed'].includes(rows[i].qualityStatus)){if(verified.has(i))throw Error('doublecount');verified.set(i,'explicit');}
if(verified.size!==10405)throw Error('verified row count');
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function stat(){return {rows:0,legalEGC:0,shortKnown:0,longKnown:0,joint:0,shortOnly:0,longOnly:0,neither:0,persistent:0,optional:0,join:0,shortCuts:0,longCuts:0,nonNested:0,invalidTokenCuts:0,rootOptional:new Map(),sourceRoots:new Map(),allRoots:new Set(),lengthBands:{}}}
const all=Array.from({length:3},stat),scope=Array.from({length:3},stat),sources=new Map(),scopeRows=[];
function cuts(a){let p=0;return new Set(a.map(x=>p+=x.length))}
for(let i=0;i<rows.length;i++){
 const r=rows[i],f=folds[i],root=roots[i],source=r.contextSource||r.priorSource||r.source||'unknown',isVerified=verified.has(i),len=r.text.length,lb=len<40?'short<40':len<80?'mid40-79':'long80+';
 if(!sources.has(source))sources.set(source,{original:stat(),verified:stat()});const z=sources.get(source),targets=[all[f],z.original,...(isVerified?[scope[f],z.verified]:[])];
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row');
 const S=cuts(r.tokens),L=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]),safe=new Set([...seg.segment(r.text)].map(x=>x.index).concat(r.text.length));
 for(const v of targets){v.rows++;v.allRoots.add(root);v.lengthBands[lb]=(v.lengthBands[lb]||0)+1;}
 for(const p of L)if(!S.has(p))throw Error('non nested labels');
 for(const p of new Set([...S,...L]))if(p<r.text.length&&(!safe.has(p)||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(r.text[p])||/[เแโใไ]/.test(r.text[p-1])))for(const v of targets)v.invalidTokenCuts++;
 if(isVerified)scopeRows.push({rowIndexV13:i,id:r.id,root,fold:f,exactAnnotationIdentitySHA256:identity(r),origin:verified.get(i)});
 for(const q of runs(r.text)){if(!q.thai)continue;for(const {t}of features(q.text)){
  const p=q.start+t;if(!safe.has(p)||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(r.text[p])||/[เแโใไ]/.test(r.text[p-1]))continue;
  const sk=!sm.has(p),lk=!lm.has(p),a=+S.has(p),b=+L.has(p);
  for(const v of targets){
   v.legalEGC++;v.shortKnown+=+sk;v.longKnown+=+lk;v.shortCuts+=sk?a:0;v.longCuts+=lk?b:0;
   if(sk&&lk){v.joint++;if(b>a)v.nonNested++;else if(a&&b)v.persistent++;else if(a&&!b){v.optional++;v.rootOptional.set(root,(v.rootOptional.get(root)||0)+1);if(!v.sourceRoots.has(source))v.sourceRoots.set(source,new Set());v.sourceRoots.get(source).add(root);}else v.join++;}
   else if(sk)v.shortOnly++;else if(lk)v.longOnly++;else v.neither++;
  }
 }}
}
function report(v){const {rootOptional,sourceRoots,allRoots,...x}=v;return {...x,rootCount:allRoots.size,optionalRoots:rootOptional.size,maxRootShare:x.optional?Math.max(...rootOptional.values())/x.optional:0,maxSourceShare:rootOptional.size?Math.max(...[...sourceRoots.values()].map(s=>s.size))/rootOptional.size:0};}
const A=all.map(report),V=scope.map(report),orig=A.reduce((n,x)=>n+x.shortKnown,0),known=V.reduce((n,x)=>n+x.shortKnown,0),joint=V.reduce((n,x)=>n+x.joint,0),optional=V.reduce((n,x)=>n+x.optional,0),op=A.reduce((n,x)=>n+x.shortCuts,0)/orig,vp=V.reduce((n,x)=>n+x.shortCuts,0)/known;
const sourceReport=Object.fromEntries([...sources].map(([s,x])=>[s,{original:report(x.original),verified:report(x.verified),retention:x.verified.shortKnown/x.original.shortKnown,originalMass:x.original.shortKnown/orig}]));
const sourceFails=Object.entries(sourceReport).filter(([s,x])=>x.originalMass>=.02&&x.retention<.8).map(([s,x])=>({source:s,retention:x.retention,originalMass:x.originalMass}));
const checks={conditionalOriginalFail:!cert.coverageGate,rows:scopeRows.length===10405,overallJoint:joint>=250000,optional:optional>=1800&&optional/joint>=.005,withinVerifiedJoint:joint/known>=.98,originalHardSRetention:known/orig>=.9,foldRetention:V.every((v,i)=>v.shortKnown/A[i].shortKnown>=.85),sourceRetention:sourceFails.length===0,cutPrevalenceShift:Math.abs(vp-op)<=.02,foldSupport:V.every(v=>v.joint>=70000&&v.optional>=400&&v.optionalRoots>=200&&v.persistent>=10000&&v.join>=10000&&v.maxRootShare<=.05&&v.maxSourceShare<=.8&&v.nonNested===0&&v.invalidTokenCuts===0)};
const agg={originalRows:rows.length,eligibleRows:scopeRows.length,excludedRows:rows.length-scopeRows.length,originalHardS:orig,eligibleHardS:known,originalHardSRetention:known/orig,eligibleJoint:joint,withinScopeJointFraction:joint/known,originalDenominatorJointFraction:joint/orig,optional,originalCutPrevalence:op,verifiedCutPrevalence:vp,cutPrevalenceShiftPP:(vp-op)*100,original:F(A),verified:F(V),sourceReport,sourceFails,excludedNaturalSuffixPositions:34639,checks,pass:Object.values(checks).every(Boolean)};
function F(x){return x}
fs.writeFileSync('verified-scope-private.jsonl',scopeRows.map(x=>JSON.stringify(x)).join('\n')+'\n');fs.writeFileSync('readiness-aggregate.json',JSON.stringify(agg,null,2)+'\n');
console.log(JSON.stringify({eligibleRows:agg.eligibleRows,excludedRows:agg.excludedRows,originalHardS:orig,eligibleHardS:known,originalHardSRetention:agg.originalHardSRetention,eligibleJoint:joint,withinScopeJointFraction:agg.withinScopeJointFraction,originalDenominatorJointFraction:agg.originalDenominatorJointFraction,optional,cutPrevalenceShiftPP:agg.cutPrevalenceShiftPP,sourceFails,checks,pass:agg.pass},null,2));
