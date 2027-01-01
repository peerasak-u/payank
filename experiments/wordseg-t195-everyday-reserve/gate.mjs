import fs from 'node:fs';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';const{runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const F=JSON.parse(fs.readFileSync('models-freeze.json')),S=JSON.parse(fs.readFileSync('selection-aggregate.json')),map=JSON.parse(fs.readFileSync('raw-map-private.json'));
if(sha('selection-aggregate.json')!==F.selectionSHA256||sha('raw-map-private.json')!==F.rawMapSHA256||Object.keys(map).length!==144||Object.values(map).some(r=>r.partition!=='held'))throw Error('frozen raw mismatch');
const rev={A:new Map,B:new Map,C:new Map};for(let i=1;i<=4;i++){const raw=read('raw-batch-'+i+'.jsonl');for(const k of Object.keys(rev)){const a=read('review-'+k+i+'.jsonl');if(a.length!==raw.length)throw Error('review count');for(const r of a){if(rev[k].has(r.reviewId)||!raw.some(x=>x.reviewId===r.reviewId))throw Error('review id');rev[k].set(r.reviewId,r)}}}
for(const r of Object.values(rev))if(r.size!==144)throw Error('review total');
function cuts(ts){let n=0,s=new Set;for(const t of ts){n+=t.length;s.add(n)}s.delete(n);return s}
function grammar(t){let e=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(x=>x.index)),le=new Set,blocked=new Set;for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)(legal(q.text,i)&&e.has(q.start+i)?le:blocked).add(q.start+i);return{e,le,blocked}}
function valid(r,t,g){if(!r||!['high','uncertain'].includes(r.confidence))return false;const a=r.shortTokens,b=r.longTokens;if(!Array.isArray(a)||!Array.isArray(b)||a.join('')!==t||b.join('')!==t||[...a,...b].some(x=>!x||(/\p{White_Space}/u.test(x)&&/\P{White_Space}/u.test(x))))return false;let s=cuts(a),l=cuts(b);return[...l].every(x=>s.has(x))&&[...s].every(x=>g.e.has(x)&&!g.blocked.has(x))}
function masks(r){const b=r.uncertaintyPositions??r.uncertainPositions??[];return{s:new Set([...b,...(r.shortUncertainPositions??[]),...(r.uncertaintyShort??[])]),l:new Set([...b,...(r.longUncertainPositions??[]),...(r.uncertaintyLong??[])])}}
let rows=[],partial=[],reject=[],stats={raw:144,longStrict:0,shortLongStrict:0,partial:0,rejected:0,invalid:0,unlocalized:0,byDocument:{}};
for(const[id,r]of Object.entries(map)){const t=r.text,g=grammar(t),rs=Object.values(rev).map(m=>m.get(id)),a=stats.byDocument[r.document]??={raw:0,longStrict:0,partial:0,rejected:0};a.raw++;
const fail=why=>{stats.rejected++;a.rejected++;reject.push({id,why})};if(!rs.every(x=>valid(x,t,g))){stats.invalid++;fail('invalid');continue}
const ms=rs.map(masks);if(rs.some((x,i)=>x.confidence==='uncertain'&&!ms[i].s.size&&!ms[i].l.size)){stats.unlocalized++;fail('unlocalized');continue}
if(ms.some(m=>[...m.s,...m.l].some(p=>!Number.isInteger(p)||p<=0||p>=t.length||!g.e.has(p)||g.blocked.has(p)))){stats.invalid++;fail('invalid mask');continue}
const high=rs.every(x=>x.confidence==='high')&&ms.every(m=>!m.s.size&&!m.l.size),longExact=rs.every(x=>JSON.stringify(x.longTokens)===JSON.stringify(rs[0].longTokens)),shortExact=rs.every(x=>JSON.stringify(x.shortTokens)===JSON.stringify(rs[0].shortTokens));
const row={id,text:t,tokens:rs[0].longTokens,shortTokens:rs[0].shortTokens,partition:'held',source:r.document,family:r.family,shortUnanimous:high&&shortExact,longMaskPositions:[]};
if(high&&longExact){rows.push(row);stats.longStrict++;stats.shortLongStrict+=shortExact;a.longStrict++;continue}
const cl=rs.map(x=>cuts(x.longTokens)),mask=new Set;for(const p of g.le)if(cl.some(c=>c.has(p)!==cl[0].has(p))||ms.some(m=>m.l.has(p)))mask.add(p);row.longMaskPositions=[...mask].sort((a,b)=>a-b);if(g.le.size&&mask.size/g.le.size<=.10){partial.push(row);stats.partial++;a.partial++}else{fail('too much long mask')}
}
const write=(p,a)=>fs.writeFileSync(p,a.map(r=>JSON.stringify(r)).join('\n')+'\n');
write('held-long-strict-private.jsonl',rows);write('held-long-partial-private.jsonl',partial);write('quarantine-private.jsonl',reject);
stats.docsWithStrict=new Set(rows.map(r=>r.source)).size;stats.eligiblePrimary=rows.length>=50&&stats.docsWithStrict>=25;
stats.scope='Predeclared primary exact unanimous LONG with all high and individually valid S/L, no uncertainty; short label need not agree unless separately counting strict intersection. Partial stable LONG diagnostic only. EVAL-only.';
stats.strictSHA256=sha('held-long-strict-private.jsonl');stats.partialSHA256=sha('held-long-partial-private.jsonl');fs.writeFileSync('gate-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify({...stats,byDocument:undefined}));
