import fs from'node:fs';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const{runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),parse=f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const map=JSON.parse(fs.readFileSync('raw-map-private.json')),sel=JSON.parse(fs.readFileSync('selection-aggregate.json'));if(sha('raw-map-private.json')!==sel.mapSHA256)throw Error('frozen raw changed');
const reviews={A:new Map,B:new Map,C:new Map};
for(let i=1;i<=12;i++){
 const raw=parse('raw-batch-'+i+'.jsonl');for(const lab of ['A','B','C']){
  const rs=parse('review-'+lab+i+'.jsonl');if(rs.length!==raw.length)throw Error('coverage '+lab+i);
  for(const r of rs){if(reviews[lab].has(r.reviewId)||!raw.some(x=>x.reviewId===r.reviewId))throw Error('ID mismatch');reviews[lab].set(r.reviewId,r)}
 }}
for(const m of Object.values(reviews))if(m.size!==sel.rows)throw Error('all reviews required');
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}s.delete(p);return s}
function grammar(t){let le=new Set,blocked=new Set,e=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(x=>x.index));for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)(legal(q.text,i)&&e.has(q.start+i)?le:blocked).add(q.start+i);return{le,blocked,e}}
function valid(r,t,g){if(!r||!['high','uncertain'].includes(r.confidence))return false;const s=r.shortTokens,l=r.longTokens;
 if(!Array.isArray(s)||!Array.isArray(l)||s.join('')!==t||l.join('')!==t||[...s,...l].some(x=>!x||(/\p{White_Space}/u.test(x)&&/\P{White_Space}/u.test(x))))return false;
 const a=cuts(s),b=cuts(l);return[...b].every(p=>a.has(p))&&[...a].every(p=>g.e.has(p)&&!g.blocked.has(p))}
function masks(r){
 const base=r.uncertaintyPositions??r.uncertainPositions??[];
 const s=[...base,...(r.shortUncertainPositions??[]),...(r.uncertaintyShort??[])],l=[...base,...(r.longUncertainPositions??[]),...(r.uncertaintyLong??[])];return{s,l};
}
const stats={raw:0,heldRaw:0,heldStrict:0,heldRejected:0,invalid:0,unlocalizedUncertainty:0,localizedUncertainty:0,nonThaiDisagree:0,tooMuchMask:0,accepted:0,strict:0,partial:0,legal:0,masked:0,trusted:0,bySourceBand:{}},train=[],held=[],quarantine=[];
for(const[id,r]of Object.entries(map)){
 if(!['train','held'].includes(r.partition))throw Error('partition');if(r.partition==='held')stats.heldRaw++;const t=r.text,g=grammar(t),rs=['A','B','C'].map(k=>reviews[k].get(id)),key=r.source+':'+r.category,st=stats.bySourceBand[key]??={raw:0,accepted:0,legal:0,masked:0,trusted:0};stats.raw++;st.raw++;
 const reject=reason=>{quarantine.push({id,reason});if(r.partition==='held')stats.heldRejected++;};
 if(!rs.every(x=>valid(x,t,g))){stats.invalid++;reject('invalid');continue}
 const ms=rs.map(masks);
 // Reject uncertainty without precise offsets. For localized uncertainty, mask union of S/L positions.
 if(rs.some((x,i)=>x.confidence==='uncertain'&&!ms[i].s.length&&!ms[i].l.length)){stats.unlocalizedUncertainty++;reject('unlocalized');continue}
 if(rs.some(x=>x.confidence==='uncertain'))stats.localizedUncertainty++;
 if(ms.some(x=>[...x.s,...x.l].some(p=>!Number.isInteger(p)||p<=0||p>=t.length||!g.e.has(p)||g.blocked.has(p)))){stats.invalid++;reject('invalid mask');continue}
 const cs=rs.map(x=>cuts(x.shortTokens)),cl=rs.map(x=>cuts(x.longTokens));
 const all=new Set([...cs.flatMap(s=>[...s]),...cl.flatMap(s=>[...s]),...ms.flatMap(x=>[...x.s,...x.l])]);
 const sm=new Set,lm=new Set;let nonThai=0;
 for(const p of all){const u=cs.some(c=>c.has(p)!==cs[0].has(p))||ms.some(m=>m.s.includes(p));const v=cl.some(c=>c.has(p)!==cl[0].has(p))||ms.some(m=>m.l.includes(p));if(!u&&!v)continue;
  if(g.le.has(p)){if(u)sm.add(p);if(v)lm.add(p)}else if(!g.blocked.has(p))nonThai++;
 }
 if(nonThai){stats.nonThaiDisagree++;reject('non-Thai dispute');continue}
 const mask=new Set([...sm,...lm]);if(!g.le.size||mask.size/g.le.size>.10){stats.tooMuchMask++;reject('over 10% mask/no legal');continue}
 const strict=!mask.size&&rs.every(x=>x.confidence==='high');
 if(r.partition==='held'){if(!strict){reject('held not unanimous');continue}stats.heldStrict++;held.push({id:r.id,text:t,tokens:rs[0].shortTokens,longTokens:rs[0].longTokens,partition:'held',source:r.source,family:r.family});continue}
 for(const x of [stats,st]){x.accepted++;x.legal+=g.le.size;x.masked+=mask.size;x.trusted+=g.le.size-mask.size}
 stats.strict+=strict;stats.partial+=!strict;
 train.push({id:r.id,text:t,tokens:rs[0].shortTokens,longTokens:rs[0].longTokens,partition:'train',source:'T164-social',contextSource:r.source,family:r.family,maskPositions:[],shortMaskPositions:[...sm].sort((a,b)=>a-b),longMaskPositions:[...lm].sort((a,b)=>a-b),qualityStatus:strict?'unanimous':'masked'});
}
const write=(f,v)=>fs.writeFileSync(f,v.map(r=>JSON.stringify(r)).join('\n')+'\n');
const families=new Set(train.map(x=>x.family));if(held.some(x=>families.has(x.family))||stats.heldStrict+stats.heldRejected!==stats.heldRaw)throw Error('partition coverage');write('train-new-private.jsonl',train);write('held-strict-private.jsonl',held);write('quarantine-private.jsonl',quarantine);
stats.scope='Three independent blind NECTEC-inspired reviews. Only jointly trusted legal EGC positions train; uncertainty and disagreements mask, invalid/unlocalized/non-Thai or >10% masked rows quarantined. Held strict unanimous/high only, permanently excluded. No inherited labels, no reserve/official training. AI consensus is not human gold.';
stats.trainSha256=sha('train-new-private.jsonl');stats.heldSha256=sha('held-strict-private.jsonl');fs.writeFileSync('gate-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
