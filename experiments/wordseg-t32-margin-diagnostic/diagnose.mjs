import fs from 'node:fs';
import {runs} from '../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const root=new URL('../arena-t32-contextual-pair-training/',import.meta.url);
const read=(u)=>fs.readFileSync(u);const json=(u)=>JSON.parse(read(u));
const P=json(new URL('partition-private.json',root));
const arms=['base81','natural-replay','context-replay','natural-rank','context-rank'];
const scoreAt=(model,text,pos)=>{const run=runs(text).find(x=>x.thai&&x.start<pos&&pos<x.end);if(!run)return -Infinity;return model.boundary(run.text)[pos-run.start]};
const cutset=ts=>{let i=0;const out=new Set([0]);for(const t of ts){i+=t.length;out.add(i)}return out};
const held=P.pairs.filter(p=>p.split==='held');
const desc={pairs:held.length,groups:new Set(held.map(p=>P.contexts[p.plus].familyGroup)).size,identicalFocalThaiRun:0,identicalFocalRunWithDifferentOuterText:0};
const focalRun=(c,p)=>runs(c.text).find(x=>x.thai&&x.start<c.a+p.offset&&c.a+p.offset<x.end);
for(const p of held){const a=P.contexts[p.plus],b=P.contexts[p.minus],x=focalRun(a,p),y=focalRun(b,p);
 if(x&&y&&x.text===y.text&&a.a+p.offset-x.start===b.a+p.offset-y.start){desc.identicalFocalThaiRun++;if(a.text!==b.text)desc.identicalFocalRunWithDifferentOuterText++}}
function classify(model,cfg){
 const A={pairs:0,nonfiniteFocalPairs:0,bothThresholdSignsCorrect:0,correctRankThresholdMiss:0,wrongRank:0,rankTie:0,meanRankDifference:0,contexts:0,nonfiniteCompetingParse:0,desiredParsePreferred:0,alternativePreferred:0,parseTie:0,allInternalAndEndpointsCorrect:0,meanDesiredMinusAlternative:0,crossRunSyntheticPrefixScoreSame:0,crossRunSyntheticPrefixScoreCompared:0};
 let nRank=0,nParse=0;
 for(const p of held){
  const c=P.contexts[p.plus],d=P.contexts[p.minus],zp=scoreAt(model,c.text,c.a+p.offset),zm=scoreAt(model,d.text,d.a+p.offset);A.pairs++;
  if(!Number.isFinite(zp)||!Number.isFinite(zm))A.nonfiniteFocalPairs++;
  else{nRank++;A.meanRankDifference+=zp-zm;if(zp>cfg.threshold&&zm<=cfg.threshold)A.bothThresholdSignsCorrect++;else if(zp>zm)A.correctRankThresholdMiss++;else if(zp===zm)A.rankTie++;else A.wrongRank++}
  for(const [x,y]of [[c,d],[d,c]]){
   A.contexts++;const desired=x.cuts.filter(t=>!y.cuts.includes(t)),alt=y.cuts.filter(t=>!x.cuts.includes(t));
   const ds=desired.map(t=>scoreAt(model,x.text,x.a+t)-cfg.threshold),as=alt.map(t=>scoreAt(model,x.text,x.a+t)-cfg.threshold);
   if([...ds,...as].some(z=>!Number.isFinite(z)))A.nonfiniteCompetingParse++;
   else{let delta=ds.reduce((a,b)=>a+b,0)-as.reduce((a,b)=>a+b,0);nParse++;A.meanDesiredMinusAlternative+=delta;if(delta>0)A.desiredParsePreferred++;else if(delta<0)A.alternativePreferred++;else A.parseTie++}
   const C=cutset(model.tokenize(x.text)),actual=[...C].filter(t=>x.a<t&&t<x.b).map(t=>t-x.a);
   if(C.has(x.a)&&C.has(x.b)&&JSON.stringify(actual)===JSON.stringify(x.cuts))A.allInternalAndEndpointsCorrect++;
   // Structural invariance only: a deliberately arbitrary preceding Thai clause
   // across a space cannot change a focal score for an unchanged Thai run.
   const rr=focalRun(x,p);if(rr){const i=x.a+p.offset-rr.start,one='ข้อความแรก '+rr.text,two='บริบทอื่น '+rr.text;const a=scoreAt(model,one,'ข้อความแรก '.length+i),b=scoreAt(model,two,'บริบทอื่น '.length+i);if(Number.isFinite(a)&&Number.isFinite(b)){A.crossRunSyntheticPrefixScoreCompared++;A.crossRunSyntheticPrefixScoreSame+=+(a===b)}}
  }
 }
 A.meanRankDifference=nRank?A.meanRankDifference/nRank:null;A.meanDesiredMinusAlternative=nParse?A.meanDesiredMinusAlternative/nParse:null;
 return A;
}
let results={held:desc,scope:'Frozen T32 held pairs, no training/selection, per-context comparisons not independent families; parse margin sum over unique desired minus unique alternative cuts, not semantic probability. Prefix perturbation is structural not evidence a semantic cue matters.',arms:{}};
for(const arm of arms){const dir=new URL('package-'+arm+'/',root),cfg=json(new URL('result.json',dir)),{createModel}=await import(new URL('runtime.mjs',dir));results.arms[arm]=classify(createModel(cfg,read(new URL('weights.bin',dir))),cfg)}
fs.writeFileSync(new URL('margin-aggregate.json',import.meta.url),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
