import fs from 'node:fs';
import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
import {initialSpans} from '../T358-dotted-initial-shape/shape.mjs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const raw=read('candidate-raw-private.jsonl'),A=new Map(read('combined-author-private.jsonl').map(r=>[r.id,r])),B=new Map([0,1,2,3].flatMap(i=>read('review-b'+i+'-private.jsonl')).map(r=>[r.id,r])),q=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
if(A.size!==raw.length||B.size!==raw.length||new Set(raw.map(x=>x.id)).size!==raw.length)throw Error('inventory');
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function ref(t,r){if(!r||!Array.isArray(r.shortTokens)||r.shortTokens.join('')!==t||r.shortTokens.some(s=>typeof s!=='string'||!s.length||s.trim()!==''&&(s.trim()!==s||/\s/u.test(s))))throw Error('text roundtrip');
let at=0,cs=new Set([0]);const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);for(const s of r.shortTokens){at+=s.length;if(!egc.has(at)||at!==t.length&&!legal(t,at))throw Error('cut');cs.add(at)}
const u=r.uncertaintyPositions;if(!Array.isArray(u)||u.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||new Set(u).size!==u.length||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('uncertainty');return {cs,u,unlocalized:r.confidence==='uncertain'&&!u.length}}
const f=new Map(),stats={rows:raw.length,valid:0,eligible:0,authorMismatch:0,reviewMismatch:0,uncertaintyTarget:0,unlocalized:0,overlap:0,totalFamilies:0,acceptedFamilies:0,acceptedRows:0,positives:0,negatives:0,byCohort:{}};
function target(r){return {s:r.targetStart,e:r.targetEnd,whole:r.targetWhole===true||r.targetWhole===1||r.targetWhole==='true'};}
function label(cs,s,e){if(!cs.has(s)||!cs.has(e))return null;return ![...cs].some(p=>p>s&&p<e);}
for(const r of raw){const a=A.get(r.id),b=B.get(r.id),aa=ref(r.text,a),bb=ref(r.text,b),t=target(a);stats.valid++;
const eligible=initialSpans(r.text).some(([s,e])=>s===t.s&&e===t.e);stats.eligible+=+eligible;
const la=label(aa.cs,t.s,t.e),lb=label(bb.cs,t.s,t.e);stats.authorMismatch+=+(la!==t.whole);stats.reviewMismatch+=+(lb!==t.whole);
const unc=[...aa.u,...bb.u].some(p=>p>=t.s&&p<=t.e);stats.uncertaintyTarget+=+unc;stats.unlocalized+=+(aa.unlocalized||bb.unlocalized);stats.overlap+=+q.has(r.id);
const good=eligible&&la===t.whole&&lb===t.whole&&!unc&&!aa.unlocalized&&!bb.unlocalized&&!q.has(r.id);
const fam=String(a.cohort)+':'+String(a.pairFamily);if(!f.has(fam))f.set(fam,[]);f.get(fam).push({r,a,t,good});}
stats.totalFamilies=f.size;const accepted=[];
for(const [fam,rows] of f){if(rows.length!==2||rows[0].t.whole===rows[1].t.whole)throw Error('family mismatch');if(!rows.every(x=>x.good))continue;stats.acceptedFamilies++;for(const {r,a,t}of rows){stats.acceptedRows++;stats.positives+=+t.whole;stats.negatives+=+!t.whole;const z=stats.byCohort[a.cohort]??={rows:0,families:0};z.rows++;if(t.whole)z.families++;accepted.push({id:r.id,text:r.text,pairFamily:fam,targetStart:t.s,targetEnd:t.e,targetWhole:t.whole,cohort:a.cohort});}}
stats.gate=stats.acceptedFamilies>=40&&stats.positives>=30&&stats.negatives>=30;
fs.writeFileSync('accepted-private.jsonl',accepted.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('consensus-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
