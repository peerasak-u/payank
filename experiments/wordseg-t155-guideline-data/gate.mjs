import fs from 'node:fs';import crypto from 'node:crypto';
const R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const {runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const map=JSON.parse(fs.readFileSync('raw-map-private.json')),prepare=JSON.parse(fs.readFileSync('prepare-aggregate.json'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if(sha('raw-map-private.json')!==prepare.mapSha256)throw Error('map changed');
const parse=f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const cuts=a=>{let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}s.delete(p);return s}
function grammar(t){const le=new Set,blocked=new Set,egc=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(x=>x.index));for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)(legal(q.text,i)&&egc.has(q.start+i)?le:blocked).add(q.start+i);return{le,blocked,egc}}
function valid(x,t,g){const s=x.shortTokens,l=x.longTokens;if(!Array.isArray(s)||!Array.isArray(l)||s.join('')!==t||l.join('')!==t||[...s,...l].some(x=>!x||(/\p{White_Space}/u.test(x)&&/\P{White_Space}/u.test(x))))return false;
 const a=cuts(s),b=cuts(l);return[...b].every(p=>a.has(p))&&[...a].every(p=>g.egc.has(p)&&!g.blocked.has(p))}
const B=new Map,C=new Map,stats={raw:0,invalid:0,uncertain:0,nonThaiDisagree:0,trainAccepted:0,trainStrict:0,trainPartial:0,heldStrict:0,heldRejected:0,masked:0,legal:0,trusted:0,byAuthor:{}},train=[],held=[],quarantine=[];
for(const a of ['prefix','compound','loan','mixed']){
const raw=parse('raw-'+a+'.jsonl');for(const [m,lab]of [[B,'B'],[C,'C']]){
 const rs=parse('review-'+lab+'-'+a+'.jsonl');if(rs.length!==raw.length)throw Error('count');
 for(const r of rs){if(m.has(r.reviewId)||!raw.some(x=>x.reviewId===r.reviewId))throw Error('id');m.set(r.reviewId,r)}
}}
if(B.size!==Object.keys(map).length||C.size!==B.size)throw Error('review coverage');
for(const[id,r]of Object.entries(map)){
 const b=B.get(id),c=C.get(id),t=r.text,g=grammar(t),x=stats.byAuthor[r.author]??={raw:0,train:0,held:0,invalid:0,uncertain:0,masked:0,trusted:0};
 stats.raw++;x.raw++;if(r.partition!=='train'&&r.partition!=='held')throw Error('partition');
 if(![r,b,c].every(a=>valid(a,t,g))){stats.invalid++;x.invalid++;quarantine.push({id,reason:'invalid'});if(r.partition==='held')stats.heldRejected++;continue}
 if(b.confidence!=='high'||c.confidence!=='high'){stats.uncertain++;x.uncertain++;quarantine.push({id,reason:'uncertain'});if(r.partition==='held')stats.heldRejected++;continue}
 const as=cuts(r.shortTokens),al=cuts(r.longTokens),bs=cuts(b.shortTokens),bl=cuts(b.longTokens),cs=cuts(c.shortTokens),cl=cuts(c.longTokens);
 const all=new Set([...as,...al,...bs,...bl,...cs,...cl]),sm=[],lm=[];let nonThai=0;
 for(const p of all){
  const s=as.has(p)===bs.has(p)&&as.has(p)===cs.has(p),l=al.has(p)===bl.has(p)&&al.has(p)===cl.has(p);
  if(!s||!l){if(g.le.has(p)){if(!s)sm.push(p);if(!l)lm.push(p)}else nonThai++}
 }
 stats.nonThaiDisagree+=nonThai;
 const mask=new Set([...sm,...lm]),strict=!mask.size&&!nonThai;
 if(r.partition==='held'){
  if(!strict){stats.heldRejected++;quarantine.push({id,reason:'held not unanimous'});continue}
  stats.heldStrict++;x.held++;held.push({id:'T155-'+id,text:t,tokens:r.shortTokens,longTokens:r.longTokens,family:r.family,source:'T155-'+r.author,partition:'held'});continue
 }
 // No benefit training a disputed non-Thai unit; skip entire row when non-Thai mismatch.
 if(nonThai||!g.le.size||mask.size/g.le.size>.10){quarantine.push({id,reason:'non-Thai/large disagreement'});continue}
 stats.trainAccepted++;stats.trainStrict+=strict;stats.trainPartial+=!strict;x.train++;stats.legal+=g.le.size;stats.masked+=mask.size;x.masked+=mask.size;stats.trusted+=g.le.size-mask.size;x.trusted+=g.le.size-mask.size;
 train.push({id:'T155-'+id,text:t,tokens:r.shortTokens,longTokens:r.longTokens,partition:'train',source:'T155-guideline',contextSource:'T155-'+r.author,family:r.family,shortMaskPositions:sm.sort((a,b)=>a-b),longMaskPositions:lm.sort((a,b)=>a-b),maskPositions:[],qualityStatus:strict?'unanimous':'masked'});
}
const fam=new Set(train.map(r=>r.family));if(held.some(r=>fam.has(r.family)))throw Error('family leak');
const write=(f,v)=>fs.writeFileSync(f,v.map(r=>JSON.stringify(r)).join('\n')+'\n');
write('train-new-private.jsonl',train);write('held-strict-private.jsonl',held);write('quarantine-private.jsonl',quarantine);
stats.scope='A author plus B/C independent blind, both high; retain consensus legal positions only; mask differences across short/long, quarantine >10% or non-Thai. Held family strict only and never train. Not human gold.';
stats.trainSha256=sha('train-new-private.jsonl');stats.heldSha256=sha('held-strict-private.jsonl');fs.writeFileSync('gate-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats)
