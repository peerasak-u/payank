import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';
const W=path.dirname(process.cwd()),R=process.env.PAYANK_WORKDIR||process.cwd();
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const base=W+'/payank-t86-context-growth/clean-features-private.u32',baseRows=fs.readFileSync(W+'/payank-t86-context-growth/clean-train-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const seen=new Set(baseRows.map(r=>r.text.replace(/\s+/gu,''))); const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const sources={T88:'payank-t88-nonwiki-quality/quality-strict-train-private.jsonl',T92:'payank-t92-contrast-coverage/dataset-final-private.jsonl',T98:'payank-t98-diverse-raw/quality-strict-train-private.jsonl',T99:'payank-t99-long-lexical-coverage/dataset-final-private.jsonl'};
const seeds=['20270101-cohort-A','20270101-cohort-B'],N=8000,summary={scope:'Matched cohort ablation; v7 fixed base; whole-row hash order per cohort and replicate, final row deterministic feature-record subsample, exact 8000 supervised positions each. Fit-only; never old weak labels or teacher targets; train-only rows. Added-data package effect, not isolated categorical effects.',base:{rows:baseRows.length,positions:fs.statSync(base).size/172},budget:N,seeds,arms:{}};
fs.mkdirSync('control',{recursive:true});fs.symlinkSync(base,'control/clean-features-private.u32');
for(const [cohort,file] of Object.entries(sources)){
 const candidates=[];let eligible=0;const own=new Set();
 for(const line of fs.readFileSync(W+'/'+file,'utf8').trim().split('\n')){
  const r=JSON.parse(line);if(r.partition!=='train')continue;
  const norm=r.text.replace(/\s+/gu,'');if(seen.has(norm)||own.has(norm))continue;own.add(norm);
  if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');
  const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set(r.maskPositions),lm=new Set(r.longMaskPositions||[]),recs=[];
  for(const q of runs(r.text)){if(!q.thai)continue;for(const {t,f}of features(q.text)){
   const at=q.start+t;if(sm.has(at))continue;const a=+s.has(at),b=lm.has(at)?a:+l.has(at);if(b>a||f.length<41)throw Error('feature');recs.push([a,b,...f.slice(0,41)]);
  }}
  if(recs.length){eligible+=recs.length;candidates.push({r,recs,norm})}
 }
 if(eligible<N)throw Error('insufficient '+cohort+' '+eligible);
 for(let si=0;si<seeds.length;si++){
  const seed=seeds[si],id=cohort.toLowerCase()+'-'+(si+1),d=path.join(process.cwd(),id);fs.mkdirSync(d,{recursive:true});
  const ordered=candidates.slice().sort((a,b)=>hash(seed+'|'+a.norm).localeCompare(hash(seed+'|'+b.norm)));const recs=[],rows=[],sources={},lengthBands={},quality={};let partial=0,shortMasked=0,longMasked=0,chars=0;
  for(const x of ordered){if(recs.length===N)break;let take=x.recs;
   if(recs.length+take.length>N){partial++;take=take.map((v,i)=>({v,i,h:hash(seed+'|'+x.norm+'|'+i)})).sort((a,b)=>a.h.localeCompare(b.h)).slice(0,N-recs.length).sort((a,b)=>a.i-b.i).map(a=>a.v)}
   recs.push(...take);rows.push(x.r);chars+=x.r.text.length;shortMasked+=(x.r.maskPositions||[]).length;longMasked+=(x.r.longMaskPositions||[]).length;
   const src=x.r.source||x.r.domain||'unknown',len=x.r.text.length,band=len<40?'short':len<80?'medium':'long',q=(x.r.maskPositions?.length||x.r.longMaskPositions?.length)?'partial':'exact';for(const [k,o]of [[src,sources],[band,lengthBands],[q,quality]]){o[k]??={rows:0,positions:0};o[k].rows++;o[k].positions+=take.length}
  }
  if(recs.length!==N)throw Error('budget');
  const buf=new Uint32Array(N*43);recs.forEach((r,i)=>buf.set(r,i*43));
  fs.copyFileSync(base,d+'/clean-features-private.u32');fs.appendFileSync(d+'/clean-features-private.u32',Buffer.from(buf.buffer));const b=fs.statSync(d+'/clean-features-private.u32').size/172;
  if(b!==summary.base.positions+N)throw Error('length');
  summary.arms[id]={cohort,seed,eligiblePositions:eligible,eligibleRows:candidates.length,rows:rows.length,positions:N,totalPositions:b,partialFinalRows:partial,chars,shortMasked,longMasked,sources,lengthBands,quality,shortPositive:recs.reduce((a,r)=>a+r[0],0),longPositive:recs.reduce((a,r)=>a+r[1],0),addedFeatureSha256:crypto.createHash('sha256').update(Buffer.from(buf.buffer)).digest('hex')}
 }
}
fs.writeFileSync('selection-aggregate.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2))
