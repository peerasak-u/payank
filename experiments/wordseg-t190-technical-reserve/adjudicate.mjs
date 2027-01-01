import fs from'node:fs';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';
const{runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),parse=f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const map=JSON.parse(fs.readFileSync('raw-map-private.json')),gate=JSON.parse(fs.readFileSync('gate-aggregate.json')),plan=JSON.parse(fs.readFileSync('adjudication-plan.json'));
if(sha('held-strict-private.jsonl')!==gate.heldSha256||gate.heldRaw!==131)throw Error('original strict changed');const strict=parse('held-strict-private.jsonl'),sids=new Set(strict.map(r=>r.id));
const reviews=Object.fromEntries(['A','B','C','D','E'].map(k=>[k,new Map]));
for(let i=1;i<=4;i++)for(const k of Object.keys(reviews)){const raw=parse((['D','E'].includes(k)?'adjudication-':'')+'raw-batch-'+i+'.jsonl'),rr=parse('review-'+k+i+'.jsonl');if(raw.length!==rr.length)throw Error('coverage '+k+i);for(const r of rr){if(reviews[k].has(r.reviewId)||!raw.some(x=>x.reviewId===r.reviewId))throw Error('id');reviews[k].set(r.reviewId,r)}}
if(reviews.D.size!==131-gate.heldStrict||reviews.E.size!==131-gate.heldStrict||reviews.A.size!==131||reviews.B.size!==131||reviews.C.size!==131)throw Error('review counts');
function cuts(ts){let n=0,s=new Set;for(const t of ts){n+=t.length;s.add(n)}s.delete(n);return s}
function grammar(t){let e=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(x=>x.index)),blocked=new Set;for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)if(!legal(q.text,i)||!e.has(q.start+i))blocked.add(q.start+i);return{e,blocked}}
function valid(r,t,g){if(!r||!['high','uncertain'].includes(r.confidence))return false;const a=r.shortTokens,b=r.longTokens;if(!Array.isArray(a)||!Array.isArray(b)||a.join('')!==t||b.join('')!==t||[...a,...b].some(x=>!x||(/\p{White_Space}/u.test(x)&&/\P{White_Space}/u.test(x))))return false;let s=cuts(a),l=cuts(b);return [...l].every(x=>s.has(x))&&[...s].every(x=>g.e.has(x)&&!g.blocked.has(x))}
function masks(r){const b=r.uncertaintyPositions??r.uncertainPositions??[];return{s:new Set([...b,...(r.shortUncertainPositions??[]),...(r.uncertaintyShort??[])]),l:new Set([...b,...(r.longUncertainPositions??[]),...(r.uncertaintyLong??[])])}}
const extra=[],stats={nonstrict:131-gate.heldStrict,deHighExact:0,insufficientOriginal:0,conflictOriginalStable:0,accepted:0,bySource:{}};
for(const[id,r]of Object.entries(map)){
 if(sids.has(r.id??id))continue;const t=r.text,g=grammar(t),d=reviews.D.get(id),e=reviews.E.get(id),x=stats.bySource[r.document]??={nonstrict:0,deHighExact:0,accepted:0};x.nonstrict++;
 if(!valid(d,t,g)||!valid(e,t,g)||d.confidence!=='high'||e.confidence!=='high'||JSON.stringify(d.shortTokens)!==JSON.stringify(e.shortTokens)||JSON.stringify(d.longTokens)!==JSON.stringify(e.longTokens))continue;
 stats.deHighExact++;x.deHighExact++;
 const old=['A','B','C'].map(k=>reviews[k].get(id)).filter(z=>valid(z,t,g)).map(z=>({z,s:cuts(z.shortTokens),l:cuts(z.longTokens),m:masks(z)})).filter(z=>z.z.confidence==='high'||z.m.s.size||z.m.l.size);
 if(old.length<2){stats.insufficientOriginal++;continue}
 const ds=cuts(d.shortTokens),dl=cuts(d.longTokens);let ok=true;
 // Both new independent reviewers exactly agreed. Preserve any stable unanimous original boundary with >=2 unmasked valid reviewers.
 for(const p of g.e){if(p<=0||p>=t.length||g.blocked.has(p))continue;
  for(const [k,a]of [['s',ds],['l',dl]]){const v=old.filter(o=>!o.m[k].has(p)).map(o=>o[k].has(p));if(v.length>=2&&v.every(z=>z===v[0])&&a.has(p)!==v[0])ok=false}
  if(!ok)break;
 }
 if(!ok){stats.conflictOriginalStable++;continue}
 stats.accepted++;x.accepted++;extra.push({id:r.id??id,text:t,tokens:d.shortTokens,longTokens:d.longTokens,partition:'held',source:r.document,family:r.family,shortMaskPositions:[],longMaskPositions:[],labelStatus:'adjudicated-D/E'});
}
const combined=[...strict,...extra];if(new Set(combined.map(r=>r.id)).size!==combined.length)throw Error('duplicate');
function write(f,a){fs.writeFileSync(f,a.map(r=>JSON.stringify(r)).join('\n')+'\n')}
write('held-adjudicated-private.jsonl',extra);write('held-combined-private.jsonl',combined);
stats.strictRows=strict.length;stats.combinedRows=combined.length;stats.combinedBySource=Object.fromEntries([...new Set(combined.map(r=>r.source))].map(k=>[k,combined.filter(r=>r.source===k).length]));
stats.combinedFamilies=new Set(combined.map(r=>r.family)).size;stats.eligiblePrimary=combined.length>=50&&Object.values(stats.combinedBySource).filter(n=>n>=4).length>=5&&stats.combinedFamilies>=20;
stats.scope=plan.scope;stats.originalStrictSHA256=gate.heldSha256;stats.adjudicatedSHA256=sha('held-adjudicated-private.jsonl');stats.combinedSHA256=sha('held-combined-private.jsonl');stats.planSHA256=sha('adjudication-plan.json');fs.writeFileSync('adjudication-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats)
