import fs from 'node:fs';import {initialSpans,protectInitials} from '../T358-dotted-initial-shape/shape.mjs';
import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),raw=read('candidate-raw-private.jsonl'),A=new Map(read('combined-author-private.jsonl').map(r=>[r.id,r])),B=new Map(read('combined-review-private.jsonl').map(r=>[r.id,r])),q=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
if(A.size!==raw.length||B.size!==raw.length||new Set(raw.map(x=>x.id)).size!==raw.length)throw Error('inventory');
const m0=await import('../../payank-restore-verification-T345/package/runtime.mjs');
const m1=await import('../../payank-restore-verification-T361/package/runtime.mjs');
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function spans(t){let a=[],at=0;for(const s of t){if(s.trim())a.push(at+':'+(at+s.length));at+=s.length}return new Set(a);}
function validate(t,p){if(!Array.isArray(p)||p.join('')!==t||p.some(x=>typeof x!=='string'||!x.length||x.trim()!==''&&(x.trim()!==x||/\s/u.test(x))))throw Error('surface');
const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);let at=0;for(const x of p){at+=x.length;if(!egc.has(at)||at!==t.length&&!legal(t,at))throw Error('boundary')}return egc;}
function ref(t,r){if(!r)throw Error('missing');const egc=validate(t,r.shortTokens);const u=r.uncertaintyPositions;if(!Array.isArray(u)||u.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||new Set(u).size!==u.length||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('unc');return {S:spans(r.shortTokens),u,unlocalized:r.confidence==='uncertain'&&!u.length,high:r.confidence==='high'};}
const stat={submitted:raw.length,quarantinedOverlap:q.size,valid:0,unlocalized:0,eligibleShapeSpans:0,highAgreedEligible:0,highAgreedControlRows:0,highAgreedShapeNonGold:0,changedRows:0,changedShapeSpans:0,changedShapeSupportedBoth:0,changedUnsupported:0,changedFormerGoldLost:0,counts:[[Array(3).fill(0),Array(3).fill(0)],[Array(3).fill(0),Array(3).fill(0)]],subsetByPool:{}};
for(const r of raw){const a=ref(r.text,A.get(r.id)),b=ref(r.text,B.get(r.id));stat.valid++;if(q.has(r.id))continue;if(a.unlocalized||b.unlocalized){stat.unlocalized++;continue;}
const base=m0.tokenize(r.text),cand=m1.tokenize(r.text);validate(r.text,base);validate(r.text,cand);
if(JSON.stringify(protectInitials(r.text,base))!==JSON.stringify(cand))throw Error('not same rule');
const B0=spans(base),B1=spans(cand),matches=initialSpans(r.text),target=new Set(matches.map(x=>x.join(':'))),delta=[...B1].filter(x=>!B0.has(x)),removed=[...B0].filter(x=>!B1.has(x));
stat.eligibleShapeSpans+=matches.length;
for(const [s,e] of matches){const k=s+':'+e;if(a.high&&b.high&&a.S.has(k)&&b.S.has(k))stat.highAgreedEligible++;if(a.high&&b.high&&!a.S.has(k)&&!b.S.has(k))stat.highAgreedShapeNonGold++;}
if(!matches.length&&a.high&&b.high)stat.highAgreedControlRows++;
if(JSON.stringify(base)!==JSON.stringify(cand))stat.changedRows++;
for(const k of delta){stat.changedShapeSpans++;if(!target.has(k))throw Error('change outside rule');const [s,e]=k.split(':').map(Number);
const agree=a.S.has(k)&&b.S.has(k)&&![...a.u,...b.u].some(x=>x>=s&&x<=e);
if(agree)stat.changedShapeSupportedBoth++;else stat.changedUnsupported++;
}
for(const k of removed){if(a.S.has(k)||b.S.has(k))stat.changedFormerGoldLost++;}
for(const [i,g] of [a.S,b.S].entries())for(const [j,p] of [B0,B1].entries()){const c=stat.counts[i][j];c[0]+=[...g].filter(x=>p.has(x)).length;c[1]+=p.size;c[2]+=g.size;}
}
const f1=c=>200*c[0]/(c[1]+c[2]);stat.wordF1=stat.counts.map(a=>a.map(f1));stat.deltaPP=stat.wordF1.map(z=>z[1]-z[0]);stat.gate=stat.highAgreedEligible>=20&&stat.highAgreedControlRows>=20&&stat.changedUnsupported===0&&stat.changedFormerGoldLost===0&&stat.deltaPP.every(d=>d>0);
fs.writeFileSync('result-aggregate.json',JSON.stringify(stat,null,2)+'\n');console.log(stat);
