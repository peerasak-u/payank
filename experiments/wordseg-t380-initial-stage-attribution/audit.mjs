import fs from 'node:fs';import{createModel as make,trace}from './instrumented/runtime.mjs';import{createModel as original}from '../T342-seed-soup/runtime-rounded/runtime.mjs';import{initialSpans,protectInitials}from '../T358-dotted-initial-shape/shape.mjs';
const items=[['T370','../T370-marker-training-consensus/accepted-private.jsonl'],['T374','../T374-marker-training-consensus/accepted-private.jsonl']].flatMap(([pool,p])=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse).map(r=>({...r,pool})));
const folds=JSON.parse(fs.readFileSync('../T373-paired-marker-margin/pair-folds-private.json'));if(items.length!==262)throw Error('inventory');
const models=[0,1,2].map(k=>{let p='../T342-seed-soup/rounded-new-f'+k,raw=fs.readFileSync(p+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(p+'-config.json')),w=new Int8Array(raw.buffer,raw.byteOffset,raw.length);return{normal:original(cfg,w),instrumented:make(cfg,w)}});
function bounds(tokens){let at=0,s=new Set([0]),intervals=[];for(const t of tokens){intervals.push([at,at+t.length]);at+=t.length;s.add(at)}return {s,intervals}}
function exact(b,a,z){return b.intervals.some(([i,j])=>i===a&&j===z)}
function aligned(b,a,z){return b.s.has(a)&&b.s.has(z)}
function empty(){return{rows:0,positive:0,negative:0,preAligned:0,preAtomic:0,prePositiveTP:0,preNegativeFP:0,postPositiveTP:0,postNegativeFP:0,overlayPositiveTP:0,overlayNegativeFP:0,prePositiveMiss:0,preNegativeNotWhole:0,T25CausedNegativeWhole:0,T25ExactProposalPresentPositiveMiss:0,T25ExactProposalPresentNegative:0,T25ExactProposalAcceptedPositive:0,T25ExactProposalAcceptedNegative:0,postPositiveMissReachableFromPre:0,postPositiveMissNoExactProposal:0,postPositiveMissBlockedByPartialMerge:0,postPositiveMissAlignedPost:0,overlayAddedTP:0,overlayAddedFP:0,positiveExactProposalCount:0,negativeExactProposalCount:0,allProposals:0,allChosen:0,negativePreInternalMarkerParity:0,positivePreInternalMarkerParity:0,negativePreWholeMarkerCount:0,negativeMarkerShapeUnits:0,negativeMarkerProposalExists:0,negativeMarkerProposalPassNativeThreshold:0,negativeAllMarkerProposalsAvailable:0,negativeAllMarkerProposalsPassThreshold:0,negativeFalseWholeAllMarkerProposalsAvailable:0,negativeFalseWholeAllMarkerProposalsPassThreshold:0}}
const agg={total:empty(),T370:empty(),T374:empty()},stagePrivate=[];
for(const r of items){
 const k=folds[r.pool+':'+r.cohort+':'+r.pairFamily];if(k===undefined)throw Error('fold mapping');const m=models[k],a=r.targetStart,b=r.targetEnd,y=+r.targetWhole,t=r.text;
 const z=trace(m.instrumented,t),p=m.normal.tokenize(t),o=protectInitials(t,p);if(JSON.stringify(z.tokens)!==JSON.stringify(p)||[z.pre,z.tokens,o].some(x=>x.join('')!==t))throw Error('instrumentation parity');
 if(initialSpans(t).filter(([u,v])=>u===a&&v===b).length!==1)throw Error('shape span');
 const B=bounds(z.pre),P=bounds(p),O=bounds(o),[pre,post,over]=[B,P,O].map(q=>+exact(q,a,b)),prealign=aligned(B,a,b),postal=aligned(P,a,b),proposals=z.proposals.filter(q=>q.start===a&&q.end===b),picked=z.chosen.some(q=>q.start===a&&q.end===b);
 if(post!==+picked+pre||pre&&picked)throw Error('stage whole attribution');
 const internal=[];for(let i=a;i<b-1;i++)if(t[i]==='.')internal.push(i+1);
 const markerParity=internal.every(i=>B.s.has(i)),dotsInside=[];for(let i=a;i<b;i++)if(t[i]==='.')dotsInside.push(i);
 const markerSpans=dotsInside.map((v,i)=>[i?dotsInside[i-1]+1:a,v+1]);
 const markerProposals=markerSpans.map(([u,v])=>z.proposals.filter(q=>q.start===u&&q.end===v));
 const available=markerProposals.filter(a=>a.length).length,pass=markerProposals.filter(a=>a.some(q=>q.p>=.3)).length;
 const allInternalCuts=[...B.s].filter(i=>i>a&&i<b);
 const individualMarkers=dotsInside.length&&dotsInside.every((v,i)=>exact(B,i?dotsInside[i-1]+1:a,v+1));
 for(const s of [agg.total,agg[r.pool]]){
 s.rows++;s.positive+=y;s.negative+=1-y;s.preAligned+=prealign;s.preAtomic+=pre;
 s.prePositiveTP+=y&&pre;s.preNegativeFP+=!y&&pre;s.postPositiveTP+=y&&post;s.postNegativeFP+=!y&&post;s.overlayPositiveTP+=y&&over;s.overlayNegativeFP+=!y&&over;
 s.prePositiveMiss+=y&&!pre;s.preNegativeNotWhole+=!y&&!pre;s.T25CausedNegativeWhole+=!y&&post&&!pre;
 s.T25ExactProposalPresentPositiveMiss+=y&&!post&&proposals.length>0;s.T25ExactProposalPresentNegative+=!y&&proposals.length>0;
 s.T25ExactProposalAcceptedPositive+=y&&picked;s.T25ExactProposalAcceptedNegative+=!y&&picked;
 s.postPositiveMissReachableFromPre+=y&&!post&&prealign;s.postPositiveMissNoExactProposal+=y&&!post&&!proposals.length;s.postPositiveMissBlockedByPartialMerge+=y&&!post&&!postal;s.postPositiveMissAlignedPost+=y&&!post&&postal;
 s.overlayAddedTP+=y&&over&&!post;s.overlayAddedFP+=!y&&over&&!post;
 s.positiveExactProposalCount+=y*proposals.length;s.negativeExactProposalCount+=(1-y)*proposals.length;s.allProposals+=z.proposals.length;s.allChosen+=z.chosen.length;
 s.negativePreInternalMarkerParity+=!y&&markerParity;s.positivePreInternalMarkerParity+=y&&markerParity;s.negativePreWholeMarkerCount+=!y&&individualMarkers;
 if(!y){s.negativeMarkerShapeUnits+=markerSpans.length;s.negativeMarkerProposalExists+=available;s.negativeMarkerProposalPassNativeThreshold+=pass;
 s.negativeAllMarkerProposalsAvailable+=available===markerSpans.length;s.negativeAllMarkerProposalsPassThreshold+=pass===markerSpans.length;
 if(post){s.negativeFalseWholeAllMarkerProposalsAvailable+=available===markerSpans.length;s.negativeFalseWholeAllMarkerProposalsPassThreshold+=pass===markerSpans.length;}}
 }
 stagePrivate.push({id:r.id,pool:r.pool,fold:k,y,prealign,postal,pre,post,over,picked,proposals:proposals.length,allInternalCuts:allInternalCuts.length,dotCount:dotsInside.length,internalMarkerParity:markerParity,individualMarkers:!!individualMarkers});
}
fs.writeFileSync('stage-private.jsonl',stagePrivate.map(x=>JSON.stringify(x)).join('\n')+'\n');
fs.writeFileSync('stage-aggregate.json',JSON.stringify({instrumentParity:items.length,scope:'Training-only accepted T370/T374 families, T373 fold mapping, no ranking or fitting',...agg},null,2)+'\n');
console.log(agg)
