import fs from 'node:fs';
import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const idfields=['id','text','tokens','longTokens','maskPositions','shortMaskPositions','longMaskPositions','partition','reviewStatus','qualityStatus','short','long','textSha256','reviewId'].sort();
function identity(r){return sha(JSON.stringify(Object.fromEntries(idfields.map(k=>[k,r[k]??null]))))}
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
function legalSet(text){return new Set([...seg.segment(text)].map(x=>x.index).filter(i=>i>0&&i<text.length&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(text[i])&&!/[เแโใไ]/.test(text[i-1])))}
function trustedGeometry(r){
 const legal=legalSet(r.text),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]),s=new Set(),l=new Set(),joint=new Set(),native=new Set();
 for(const run of runs(r.text)){if(!run.thai)continue;for(const {t}of features(run.text)){
   const p=run.start+t;native.add(p);if(!legal.has(p))continue;
   if(!sm.has(p))s.add(p);if(!lm.has(p))l.add(p);if(!sm.has(p)&&!lm.has(p))joint.add(p);
 }}
 return {legal,sm,lm,s,l,joint,native};
}
function cuts(tokens,text,legal){
 if(!Array.isArray(tokens)||!tokens.length||tokens.some(t=>typeof t!=='string'||!t.length)||tokens.join('')!==text)throw Error('reconstruction');
 const out=new Set();let pos=0,previousWhitespace=false;
 for(const t of tokens){
  if(/\s/u.test(t)&&!/^\s+$/u.test(t))throw Error('nonstandalone_whitespace'); const whitespace=/^\s+$/u.test(t);if(whitespace&&previousWhitespace)throw Error('split_whitespace_run');previousWhitespace=whitespace;
  pos+=t.length;if(pos<text.length){if(!legal.has(pos))throw Error('illegal_cut');out.add(pos);}
 }return out;
}
function offsets(arr,legal){
 if(!Array.isArray(arr)||arr.some(x=>!Number.isInteger(x)||!legal.has(x))||new Set(arr).size!==arr.length)throw Error('invalid_uncertainty_offsets');
 return new Set(arr);
}
function validateReview(row,rev,g){
 if(!rev)return {ok:false,reason:'missing_review'};
 try{
  if(rev.id!==row.id)throw Error('id_mismatch');
  if(!['high','uncertain'].includes(rev.confidence))throw Error('invalid_confidence');
  const S=cuts(rev.shortTokens,row.text,g.legal),L=cuts(rev.longTokens,row.text,g.legal);
  for(const p of L)if(!S.has(p))throw Error('non_nested');
  const common=offsets(rev.uncertaintyPositions,g.legal),SS=rev.shortUncertaintyPositions===undefined?null:offsets(rev.shortUncertaintyPositions,g.legal),LL=rev.longUncertaintyPositions===undefined?null:offsets(rev.longUncertaintyPositions,g.legal);
  // General uncertainty is conservatively both tasks unless a complete task-specific partition explicitly accounts for that same exact union.
  let us=new Set(common),ul=new Set(common);
  if(SS!==null||LL!==null){
   if(SS===null||LL===null)throw Error('incomplete_task_uncertainty');
   const union=new Set([...SS,...LL]);
   if(union.size!==common.size||[...union].some(p=>!common.has(p)))throw Error('uncertainty_union_mismatch');
   us=SS;ul=LL;
  }
  if(rev.confidence==='high'&&common.size)throw Error('high_with_uncertainty');
  if(rev.confidence==='uncertain'&&!common.size)throw Error('unlocalized_uncertainty');
  return {ok:true,S,L,us,ul};
 }catch(e){return {ok:false,reason:e.message}}
}
function certify(r,raw,a,b,geometry=trustedGeometry(r)){
 const aa=validateReview(raw,a,geometry),bb=validateReview(raw,b,geometry);
 if(!aa.ok||!bb.ok)return {qualified:false,reason:'invalid_or_missing_review',aReason:aa.reason??null,bReason:bb.reason??null};
 const originalS=cuts(r.tokens,r.text,geometry.legal),originalL=cuts(r.longTokens,r.text,geometry.legal);
 for(const p of originalL)if(!originalS.has(p))throw Error('original_non_nested');
 let mismatchS=0,mismatchL=0,uncertainS=0,uncertainL=0,uncertainOutsideMasks=0;
 for(const p of geometry.s){
  mismatchS+=+(aa.S.has(p)!==originalS.has(p)||bb.S.has(p)!==originalS.has(p));
  uncertainS+=+(aa.us.has(p)||bb.us.has(p));
 }
 for(const p of geometry.l){
  mismatchL+=+(aa.L.has(p)!==originalL.has(p)||bb.L.has(p)!==originalL.has(p));
  uncertainL+=+(aa.ul.has(p)||bb.ul.has(p));
 }
 // Uncertainty permitted only where original masks explicitly cover affected task, not merely outside native Thai positions.
 for(const q of [aa,bb]){
  for(const p of q.us)if(!geometry.sm.has(p))uncertainOutsideMasks++;
  for(const p of q.ul)if(!geometry.lm.has(p))uncertainOutsideMasks++;
 }
 const qualified=mismatchS===0&&mismatchL===0&&uncertainS===0&&uncertainL===0&&uncertainOutsideMasks===0;
 return {qualified,reason:qualified?'dual_exact_original_trusted':'mismatch_or_new_uncertainty',mismatchS,mismatchL,uncertainS,uncertainL,uncertainOutsideMasks};
}
function fixture(){
 // Invented simple raw; geometry injected to prove exact selective behavior independently.
 const text='ก ขคง',legal=legalSet(text),raw={id:'fixture',text};
 const r={text,tokens:['ก',' ','ข','ค','ง'],longTokens:['ก',' ','ขค','ง'],maskPositions:[3],shortMaskPositions:[3],longMaskPositions:[3]};
 const geom={legal,sm:new Set([3]),lm:new Set([3]),s:new Set([4]),l:new Set([4]),joint:new Set([4]),native:new Set([3,4])};
 const base={id:'fixture',shortTokens:r.tokens,longTokens:r.longTokens,confidence:'high',uncertaintyPositions:[]};
 const tests=[
 ['two_exact',base,base,true],
 ['masked_uncertainty',base,{...base,confidence:'uncertain',uncertaintyPositions:[3]},true],
 ['masked_disagreement',base,{...base,shortTokens:['ก',' ','ขค','ง']},true],
 ['trusted_mismatch',base,{...base,shortTokens:['ก',' ','ข','คง'],longTokens:['ก',' ','ขคง']},false],
 ['new_uncertainty',base,{...base,confidence:'uncertain',uncertaintyPositions:[4]},false],
 ['outside_native_uncertain',base,{...base,confidence:'uncertain',uncertaintyPositions:[1]},false],
 ['missing',base,null,false],
 ['unlocalized',base,{...base,confidence:'uncertain',uncertaintyPositions:[]},false],
 ['nonstandalone_ws',base,{...base,shortTokens:['ก ','ข','ค','ง']},false],
 ['invalid_nested',base,{...base,shortTokens:['ก',' ','ขคง'],longTokens:['ก',' ','ข','คง']},false],
 ['invalid_uncertainty',base,{...base,confidence:'uncertain',uncertaintyPositions:[0]},false],
 ['duplicate_uncertainty',base,{...base,confidence:'uncertain',uncertaintyPositions:[3,3]},false],
 ['high_with_uncertainty',base,{...base,uncertaintyPositions:[3]},false],
 ['task_specific',base,{...base,confidence:'uncertain',uncertaintyPositions:[3],shortUncertaintyPositions:[3],longUncertaintyPositions:[]},true],
 ['task_specific_union_conflict',base,{...base,confidence:'uncertain',uncertaintyPositions:[4],shortUncertaintyPositions:[3],longUncertaintyPositions:[]},false],
 ['incomplete_task_uncertainty',base,{...base,confidence:'uncertain',uncertaintyPositions:[3],shortUncertaintyPositions:[3]},false],
 ];
 for(const [name,a,b,want]of tests){const q=certify(r,raw,a,b,geom);if(q.qualified!==want)throw Error('fixture '+name+' '+JSON.stringify(q))}
 // combining and preposed-vowel invalid positions
 const t='เก้า';const g=legalSet(t);
 if(g.has(1)||g.has(2))throw Error('Thai/EGC fixture');
 console.log(JSON.stringify({fixtures:tests.length+2,allPassed:true,noReviewerFilesRead:true}));
}
if(process.argv.includes('--fixture')){fixture();process.exit(0)}
if(!process.argv.includes('--run-certified')&&!process.argv.includes('--inventory'))throw Error('Explicit --run-certified required after all reviewer files frozen');
const rows=read('../rebuild/v13-private.jsonl'),raws=read('raw-private.jsonl'),map=read('map-private.jsonl'),mapId=new Map(map.map(x=>[x.id,x]));
const existing=read('../T404-provenance-only/verified-provenance-supplement-private.jsonl'),oldIndexes=new Set(existing.map(x=>x.rowIndexV13));
if(raws.length!==320||map.length!==320||mapId.size!==320||oldIndexes.size!==7417)throw Error('frozen inventory mismatch');
const expected=new Set(raws.map(x=>x.id));if(expected.size!==320)throw Error('duplicate raw');
const originalById=new Map();
for(const raw of raws){
 const m=mapId.get(raw.id);if(!m||oldIndexes.has(m.rowIndexV13))throw Error('source doublecount');
 const r=rows[m.rowIndexV13];
 if(!r||r.partition!=='train'||r.id!==m.originalId||r.text!==raw.text||identity(r)!==m.exactAnnotationIdentitySHA256||['dual-reviewed','third-reviewed'].includes(r.qualityStatus))throw Error('original identity mismatch');
 originalById.set(raw.id,r);
}
if(process.argv.includes('--inventory')){
 const seen=new Set();let joint=0;
 for(let n=0;n<4;n++){const b=read('raw-b'+n+'.jsonl');if(b.length!==80)throw Error('batch size');for(const raw of b){if(seen.has(raw.id)||!expected.has(raw.id)||raw.text!==raws.find(x=>x.id===raw.id)?.text)throw Error('batch link');seen.add(raw.id);joint+=trustedGeometry(originalById.get(raw.id)).joint.size;}}
 if(seen.size!==320||joint!==15755)throw Error('inventory count');
 console.log(JSON.stringify({exactOriginalLinks:320,uniqueBatchRows:320,unresolvedOriginalJoint:joint,noReviewerFilesRead:true}));process.exit(0);
}
let outcomes=[],supplement=[],reasons={},batchCounts=[];
for(let n=0;n<4;n++){
 const batch=read('raw-b'+n+'.jsonl');if(batch.length!==80||new Set(batch.map(x=>x.id)).size!==80||batch.some(x=>!expected.has(x.id)||x.text!==raws.find(r=>r.id===x.id)?.text))throw Error('bad frozen batch');
 const ids=new Set(batch.map(x=>x.id));
 const reviewMap=side=>{
  const path='review-b'+n+'-'+side+'-private.jsonl';
  if(!fs.existsSync(path))throw Error('review file unavailable: '+path);
  const rr=read(path),m=new Map();
  for(const r of rr){if(!ids.has(r.id)||m.has(r.id))throw Error('unexpected or duplicate review ID in '+path);m.set(r.id,r)}
  return m;
 };
 const A=reviewMap('a'),B=reviewMap('b');let gained=0,qualified=0;
 for(const raw of batch){
  if(outcomes.some(x=>x.id===raw.id))throw Error('batch overlap');
  const r=originalById.get(raw.id),g=trustedGeometry(r),q=certify(r,raw,A.get(raw.id),B.get(raw.id),g);
  reasons[q.reason]=(reasons[q.reason]||0)+1;
  const result={id:raw.id,rowIndexV13:mapId.get(raw.id).rowIndexV13,originalJoint:g.joint.size,...q};
  outcomes.push(result);
  if(q.qualified){gained+=g.joint.size;qualified++;supplement.push({rowIndexV13:result.rowIndexV13,exactAnnotationIdentitySHA256:mapId.get(raw.id).exactAnnotationIdentitySHA256,reviewA:'review-b'+n+'-a-private.jsonl',reviewB:'review-b'+n+'-b-private.jsonl',opaqueId:raw.id,certification:'two fresh independent reviews exact on every originally trusted S/L task gap, original unchanged',originalJoint:g.joint.size});}
 }
 batchCounts.push({batch:n,rows:batch.length,reviewA:A.size,reviewB:B.size,qualified,jointRecovered:gained});
}
if(outcomes.length!==320||new Set(outcomes.map(x=>x.id)).size!==320)throw Error('coverage');
const recovered=supplement.reduce((n,x)=>n+x.originalJoint,0),excludedJoint=outcomes.reduce((n,x)=>n+x.originalJoint,0);
if(excludedJoint!==15755)throw Error('original denominator changed');
const total=305787+recovered,coverage=total/323468;
const agg={attempted:320,certified:supplement.length,notCertified:320-supplement.length,reasons,batches:batchCounts,excludedOriginalJoint:excludedJoint,recoveredJoint:recovered,requiredRecoveredJoint:11212,newJoint:total,originalHardS:323468,coverage,coverageGate:total>=316999,status:total>=316999?'coverage passes; separate unchanged full readiness rerun needed':'STOP: coverage gate failed; no fit'};
function write(name,x){fs.writeFileSync(name,x.map(r=>JSON.stringify(r)).join('\n')+'\n')}
write('certification-outcomes-private.jsonl',outcomes);
write('certified-provenance-supplement-private.jsonl',supplement);
fs.writeFileSync('certification-aggregate.json',JSON.stringify(agg,null,2)+'\n');
console.log(JSON.stringify(agg,null,2));
