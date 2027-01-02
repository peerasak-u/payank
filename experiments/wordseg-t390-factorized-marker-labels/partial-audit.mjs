import fs from'node:fs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';import{legal}from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const D='../T389-hybrid-context-consensus/',read=p=>fs.readFileSync(D+p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const R=read('candidate-raw-private.jsonl'),A=new Map(read('combined-author-private.jsonl').map(x=>[x.id,x])),B=new Map([0,1,2,3].flatMap(k=>read('review-b'+k+'-private.jsonl')).map(x=>[x.id,x])),q=new Set(JSON.parse(fs.readFileSync(D+'overlap-quarantine-private.json')));
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),families=new Map();
function ref(t,r){if(!r||r.shortTokens.join('')!==t||r.shortTokens.some(x=>!x||/\s/u.test(x)&&!/^\s+$/u.test(x)))throw Error('roundtrip');const egc=new Set([...seg.segment(t)].map(x=>x.index)),cuts=new Set([0]),spans=new Set();let at=0;for(const token of r.shortTokens){const e=at+token.length;spans.add(at+':'+e);at=e;if(at!==t.length&&(!egc.has(at)||!legal(t,at)))throw Error('cut');cuts.add(at)}
 const u=new Set(r.uncertaintyPositions);if(u.size!==r.uncertaintyPositions.length||[...u].some(x=>x<=0||x>=t.length||!egc.has(x))||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.size)throw Error('uncertainty');return {cuts,spans,u,unlocalized:r.confidence==='uncertain'&&!u.size}}
function agreed(a,b,p){if(a.u.has(p)||b.u.has(p)||a.cuts.has(p)!==b.cuts.has(p))return null;return +a.cuts.has(p)}
const stats={rows:R.length,eligibleShape:0,negativeRows:0,positiveRows:0,endpointUnknown:0,unlocalized:0,overlap:0,interPositions:0,interKnown:0,interUnknown:0,interKnownCut:0,interKnownJoin:0,negativeAllInterCuts:0,positiveAllInterJoins:0,negativeInterUncertain:0,negativeInterMismatch:0,dotPositions:0,dotKnownJoin:0,dotKnownCut:0,dotUnknown:0,negativeDotKnownJoin:0,negativeDotKnownCut:0,negativeDotUnknown:0,negativeExactIndividualUnits:0,negativeShapeUnits:0,negativeExactAll:0,positiveWholeBothExact:0,completeFactorPairs:0,negativeFactorOnly:0,negativeFactorGroups:0};
for(const r of R){let a=A.get(r.id),b=B.get(r.id),aa=ref(r.text,a),bb=ref(r.text,b),s=a.targetStart,e=a.targetEnd,y=+(a.targetWhole===true||a.targetWhole===1||a.targetWhole==='true'),t=r.text.slice(s,e);const fam=a.cohort+':'+a.pairFamily;
 const shapes=initialSpans(r.text).filter(([u,v])=>u===s&&v===e);stats.eligibleShape+=shapes.length===1;stats.negativeRows+=!y;stats.positiveRows+=y;stats.overlap+=q.has(r.id);stats.unlocalized+=aa.unlocalized||bb.unlocalized;
 const endpoints=agreed(aa,bb,s)===1&&agreed(aa,bb,e)===1;stats.endpointUnknown+=!endpoints;
 const allowed=shapes.length===1&&endpoints&&!q.has(r.id)&&!aa.unlocalized&&!bb.unlocalized;
 const parts=t.match(/[ก-ฮ]{1,2}\./gu)||[];if(parts.join('')!==t)throw Error('shape text');
 let at=s;const marker=parts.map(x=>{const u=at;at+=x.length;return [u,at]});
 const inter=marker.slice(0,-1).map(x=>x[1]),interLabels=inter.map(x=>agreed(aa,bb,x)),dotLabels=marker.map(x=>agreed(aa,bb,x[1]-1));
 if(allowed){
  stats.interPositions+=inter.length;for(const v of interLabels){stats.interKnown+=v!==null;stats.interUnknown+=v===null;stats.interKnownCut+=v===1;stats.interKnownJoin+=v===0}
  stats.negativeAllInterCuts+=!y&&interLabels.every(v=>v===1);stats.positiveAllInterJoins+=y&&interLabels.every(v=>v===0);
  stats.negativeInterUncertain+=!y&&inter.some(x=>aa.u.has(x)||bb.u.has(x));
  stats.negativeInterMismatch+=!y&&inter.some(x=>aa.cuts.has(x)!==bb.cuts.has(x));
  stats.dotPositions+=dotLabels.length;
  for(const v of dotLabels){stats.dotKnownJoin+=v===0;stats.dotKnownCut+=v===1;stats.dotUnknown+=v===null;stats.negativeDotKnownJoin+=!y&&v===0;stats.negativeDotKnownCut+=!y&&v===1;stats.negativeDotUnknown+=!y&&v===null}
  if(!y){stats.negativeShapeUnits+=marker.length;let exact=marker.filter(([u,v])=>aa.spans.has(u+':'+v)&&bb.spans.has(u+':'+v)&&![...aa.u,...bb.u].some(p=>p>=u&&p<=v)).length;stats.negativeExactIndividualUnits+=exact;stats.negativeExactAll+=exact===marker.length}
 }
 const wholeExact=allowed&&aa.spans.has(s+':'+e)&&bb.spans.has(s+':'+e)&&![...aa.u,...bb.u].some(p=>p>=s&&p<=e);stats.positiveWholeBothExact+=y&&wholeExact;
 const interAll=allowed&&interLabels.every(v=>v===Number(!y));
 const ar=families.get(fam)??[];ar.push({y,interAll,wholeExact,negativeExact:!y&&allowed&&marker.every(([u,v])=>aa.spans.has(u+':'+v)&&bb.spans.has(u+':'+v)&&![...aa.u,...bb.u].some(p=>p>=u&&p<=v))});families.set(fam,ar)
}
for(const a of families.values()){if(a.length!==2||a[0].y===a[1].y)throw Error('family');const p=a.find(x=>x.y),n=a.find(x=>!x.y);if(p.wholeExact&&p.interAll&&n.interAll){stats.completeFactorPairs++;stats.negativeFactorGroups++;stats.negativeFactorOnly+=!n.negativeExact}}
fs.writeFileSync('partial-audit-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats)
