import fs from 'node:fs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const R='../rebuild/',rows=fs.readFileSync(R+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),folds=JSON.parse(fs.readFileSync(R+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(R+'group-roots-private.json')),rowCounts=JSON.parse(fs.readFileSync(R+'row-counts-private.json'));
const cert=JSON.parse(fs.readFileSync('certification-aggregate.json')); if(!cert.coverageGate||cert.recoveredJoint<11212)throw Error('STOP coverage gate failed, no readiness rerun'); const parse=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse); const earlier=parse('../T404-provenance-only/verified-provenance-supplement-private.jsonl'),fresh=parse('certified-provenance-supplement-private.jsonl'),supplement=[...earlier,...fresh]; const extra=new Set(supplement.map(x=>x.rowIndexV13)); if(extra.size!==supplement.length||fresh.length!==cert.certified||fresh.reduce((n,x)=>n+x.originalJoint,0)!==cert.recoveredJoint)throw Error('duplicate or inconsistent supplement'); const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
if(rows.length!==folds.length||rows.length!==roots.length||rows.length!==rowCounts.length)throw Error('row align');
function unit(){return {rows:0,legal:0,legalEGC:0,shortKnown:0,longKnown:0,joint:0,shortOnly:0,longOnly:0,neither:0,persistent:0,optional:0,join:0,nonNested:0,nativeJoint:0,illegalTokenCuts:0,rootOptional:new Map(),sourceRoots:new Map()}}
const all=Array.from({length:3},unit),explicit=Array.from({length:3},unit);let countParity=true,nontrain=0,reconstructionFailures=0,allNestedFailures=0,quality={};
const cuts=a=>{let p=0;return new Set(a.map(x=>p+=x.length))};
for(let i=0;i<rows.length;i++){
 const r=rows[i],f=folds[i],root=roots[i],source=r.contextSource||r.priorSource||r.source||'unknown',q=r.qualityStatus||'missing';
 quality[q]=(quality[q]||0)+1;
 if(r.partition!=='train')nontrain++;
 if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text||r.tokens.some(x=>!x)||r.longTokens.some(x=>!x))reconstructionFailures++;
 const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]),safe=new Set([...seg.segment(r.text)].map(x=>x.index).concat(r.text.length));
 const group=[all[f],...((['dual-reviewed','third-reviewed'].includes(q)||extra.has(i))?[explicit[f]]:[])];
 for(const v of group)v.rows++;
 for(const x of l)if(!s.has(x))allNestedFailures++;
 for(const x of new Set([...s,...l]))if(x<r.text.length&&(!safe.has(x)||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(r.text[x])||/[เแโใไ]/.test(r.text[x-1])))for(const v of group)v.illegalTokenCuts++;
 let native=0;
 for(const qrun of runs(r.text)){if(!qrun.thai)continue;for(const {t} of features(qrun.text)){
  const at=qrun.start+t,a=+s.has(at),b=+l.has(at),sk=!sm.has(at),lk=!lm.has(at),egc=safe.has(at)&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(r.text[at])&&!/[เแโใไ]/.test(r.text[at-1]);
  if(sk&&lk)native++;
  for(const v of group){
   v.legal++;v.nativeJoint+=sk&&lk?1:0;
   if(!egc)continue;v.legalEGC++;v.shortKnown+=+sk;v.longKnown+=+lk;
   if(sk&&lk){
    v.joint++;if(b>a)v.nonNested++;
    else if(a&&b)v.persistent++;
    else if(a&&!b){
      v.optional++;v.rootOptional.set(root,(v.rootOptional.get(root)||0)+1);
      if(!v.sourceRoots.has(source))v.sourceRoots.set(source,new Set());v.sourceRoots.get(source).add(root);
    }else v.join++;
   }else if(sk)v.shortOnly++;else if(lk)v.longOnly++;else v.neither++;
  }
 }}
 if(native!==rowCounts[i])countParity=false;
}
function report(a){return a.map(v=>{
 const {rootOptional,sourceRoots,...x}=v;
 const sourceRootCounts=Object.fromEntries([...sourceRoots].map(([k,s])=>[k,s.size]));
 return {...x,optionalRootCount:rootOptional.size,maxRootOptionalShare:rootOptional.size?Math.max(...rootOptional.values())/x.optional:null,maxSourceOptionalRootShare:rootOptional.size?Math.max(...Object.values(sourceRootCounts))/rootOptional.size:null,optionalPrevalence:x.optional/x.joint,jointFractionOfHardS:x.joint/x.shortKnown,sourceRootCounts};
})}
const data={rows:rows.length,countParity,nontrain,reconstructionFailures,allNestedFailures,quality,allRecoveredTrustedByMask:report(all),verifiedSupplementPlusExplicit:report(explicit),originalHardSJointCoverage:explicit.reduce((n,v)=>n+v.joint,0)/all.reduce((n,v)=>n+v.shortKnown,0),foldOriginalHardSJointCoverage:explicit.map((v,i)=>v.joint/all[i].shortKnown),note:'T404 exact per-row archival supplement plus T406 fully dual-requalified original rows only; no original labels or masks changed. Original T403/T404 receipts unchanged.'};
const a=data.verifiedSupplementPlusExplicit,overallJoint=a.reduce((n,x)=>n+x.joint,0),overallOptional=a.reduce((n,x)=>n+x.optional,0);
const checks={
 coverage:data.originalHardSJointCoverage>=.98, overallJoint:overallJoint>=250000, optional:overallOptional>=1800, prevalence:overallOptional/overallJoint>=.005, nested:!data.allNestedFailures&&a.every(x=>x.nonNested===0), reconstruct:data.reconstructionFailures===0&&data.nontrain===0&&data.countParity,
 everyFold:a.every(x=>x.joint>=70000&&x.optional>=400&&x.optionalRootCount>=200&&x.persistent>=10000&&x.join>=10000&&x.maxRootOptionalShare<=.05&&x.maxSourceOptionalRootShare<=.8&&x.illegalTokenCuts===0)
};
data.unchangedT403Gate={checks,pass:Object.values(checks).every(Boolean),overallJoint,overallOptional,originalGateVersion:'T403 frozen',approvalStillRequired:true};
fs.writeFileSync('support-aggregate.json',JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify(data,null,2));
