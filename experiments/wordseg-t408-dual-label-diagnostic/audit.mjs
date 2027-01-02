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
const T='../T406-independent-requalification/',P='../rebuild/';
const raw=read(T+'raw-private.jsonl'),map=new Map(read(T+'map-private.jsonl').map(x=>[x.id,x])),outcomes=new Map(read(T+'certification-outcomes-private.jsonl').map(x=>[x.id,x])),orig=read(P+'v13-private.jsonl'),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const rs=new Map(raw.map(x=>[x.id,x])), seen=new Set, records=[],rowRecords=[];let parity=0,certified=0,joint=0;
function cat(a,b,g,u){return u?'uncertain':a!==b?'reviewDisagree':a===g?'bothOriginal':'bothOther'}
function state(S,L,p){return String(+S.has(p))+String(+L.has(p))}
function spanlens(tokens){let p=0,m=new Map;for(let j=0;j<tokens.length;j++){const n=tokens[j].length;for(let q=p+1;q<p+n;q++)m.set(q,n);p+=n;if(j+1<tokens.length)m.set(p,Math.max(n,tokens[j+1].length))}return m}
const lenbin=n=>n<40?'1-39':n<80?'40-79':n<160?'80-159':'160+';
const spanbin=n=>n<=2?'1-2':n<=4?'3-4':n<=6?'5-6':n<=12?'7-12':'13+';
const defectbin=n=>n===0?'0':n===1?'1':n===2?'2':n<=5?'3-5':n<=10?'6-10':'11+';
const sourceMap=new Map();const sourceName=r=>String(r.source??'unknown');
for(let batch=0;batch<4;batch++){
 const A=new Map(read(T+'review-b'+batch+'-a-private.jsonl').map(x=>[x.id,x])),B=new Map(read(T+'review-b'+batch+'-b-private.jsonl').map(x=>[x.id,x])),br=read(T+'raw-b'+batch+'.jsonl');
 if(A.size!==80||B.size!==80||br.length!==80)throw Error('inventory');
 for(const x of br){
  if(seen.has(x.id)||rs.get(x.id)?.text!==x.text)throw Error('batch link');seen.add(x.id);
  const m=map.get(x.id),r=orig[m.rowIndexV13],o=outcomes.get(x.id),root=roots[m.rowIndexV13];
  if(r.partition!=='train'||r.id!==m.originalId||r.text!==x.text||identity(r)!==m.exactAnnotationIdentitySHA256||o.rowIndexV13!==m.rowIndexV13||!Number.isInteger(root))throw Error('source identity');
  const g=trustedGeometry(r),a=validateReview(x,A.get(x.id),g),b=validateReview(x,B.get(x.id),g),c=certify(r,x,A.get(x.id),B.get(x.id),g);
  if(!a.ok||!b.ok)throw Error('review failed');
  for(const k of Object.keys(c))if(c[k]!==o[k])throw Error('outcome parity');if(o.originalJoint!==g.joint.size)throw Error('support parity');joint+=g.joint.size;certified+=+o.qualified;parity++;
  const S=cuts(r.tokens,r.text,g.legal),L=cuts(r.longTokens,r.text,g.legal),ls=spanlens(r.tokens),ll=spanlens(r.longTokens);
  const source=sourceName(r);if(!sourceMap.has(source))sourceMap.set(source,'source'+sourceMap.size);const src=sourceMap.get(source),rowLen=lenbin(r.text.length),defects=new Set,uncNative=new Set,mismatchNative=new Set;let outNonNative=new Set;
  for(const [task,gg,old,ca,cb,ua,ub,lens]of [['S',g.s,S,a.S,b.S,a.us,b.us,ls],['L',g.l,L,a.L,b.L,a.ul,b.ul,ll]]){
   for(const p of gg){
    const u=ua.has(p)||ub.has(p),C=cat(ca.has(p),cb.has(p),old.has(p),u);if(C!=='bothOriginal')defects.add(p);if(u)uncNative.add(p);if(ca.has(p)!==old.has(p)||cb.has(p)!==old.has(p))mismatchNative.add(p);
    const span=lens.get(p);if(!span)throw Error('span lookup');
    records.push({task,root,src,rowLen,old:String(+old.has(p)),span:spanbin(span),category:C,agreed:u||ca.has(p)!==cb.has(p)?null:String(+ca.has(p))});
   }
   const origMask=task==='S'?g.sm:g.lm;
   for(const p of [...ua,...ub])if(!origMask.has(p)&&!g.native.has(p))outNonNative.add(p);
  }
  for(const p of g.joint){
   const old=state(S,L,p),sa=state(a.S,a.L,p),sb=state(b.S,b.L,p),u=a.us.has(p)||b.us.has(p)||a.ul.has(p)||b.ul.has(p);
   const C=cat(sa,sb,old,u);
   records.push({task:'joint',root,src,rowLen,old,category:C,agreed:u||sa!==sb?null:sa});
  }
  if(o.qualified!==(defects.size===0&&outNonNative.size===0)){
   // EGC-illegal native positions cannot contain reviewer uncertainty, so this condition must replay.
   throw Error('row defect parity');
  }
  rowRecords.push({root,src,rowLen,qualified:o.qualified,defectBin:defectbin(defects.size),defects:defects.size,uncNative:uncNative.size,mismatchNative:mismatchNative.size,outNonNative:outNonNative.size});
 }
}
if(parity!==320||certified!==27||joint!==15755||seen.size!==320)throw Error('global parity');
const cats=['bothOriginal','bothOther','reviewDisagree','uncertain'];
function sum(rows){
 const counts=Object.fromEntries(cats.map(k=>[k,0])),balance=Object.fromEntries(cats.map(k=>[k,0])),rc=new Map;
 for(const x of rows){rc.set(x.root,(rc.get(x.root)||0)+1);counts[x.category]++}
 for(const x of rows)balance[x.category]+=1/rc.get(x.root);
 const n=rows.length,nr=rc.size,known=n-counts.uncertain,knownRoots=new Map,knownBalance=Object.fromEntries(cats.slice(0,3).map(k=>[k,0]));for(const x of rows)if(x.category!=='uncertain')knownRoots.set(x.root,(knownRoots.get(x.root)||0)+1);for(const x of rows)if(x.category!=='uncertain')knownBalance[x.category]+=1/knownRoots.get(x.root);
 const pct=(x,d)=>d?100*x/d:null;
 return{n,roots:nr,counts,allPct:Object.fromEntries(cats.map(k=>[k,pct(counts[k],n)])),rootBalancedAllPct:Object.fromEntries(cats.map(k=>[k,pct(balance[k],nr)])),knownN:known,knownRoots:knownRoots.size,knownPct:Object.fromEntries(cats.slice(0,3).map(k=>[k,pct(counts[k],known)])),rootBalancedKnownPct:Object.fromEntries(cats.slice(0,3).map(k=>[k,pct(knownBalance[k],knownRoots.size)]))};
}
function by(rows,key){const a={};for(const x of rows)(a[x[key]]??=[]).push(x);return Object.fromEntries(Object.entries(a).sort().map(([k,v])=>[k,sum(v)]))}
function rowSummary(rr){
 const c={},bal={},rc=new Map;for(const x of rr){c[x.defectBin]=(c[x.defectBin]||0)+1;rc.set(x.root,(rc.get(x.root)||0)+1);}
 for(const x of rr)bal[x.defectBin]=(bal[x.defectBin]||0)+100/rc.get(x.root)/rc.size;
 return {rows:rr.length,roots:rc.size,qualified:rr.filter(x=>x.qualified).length,defectBins:c,rootBalancedDefectBinPct:bal,zeroNativeDefectYetOutsideUncertain:rr.filter(x=>!x.defects&&x.outNonNative).length,rowsWithOutsideNativeUncertainty:rr.filter(x=>x.outNonNative).length,rowsWithNativeUncertainty:rr.filter(x=>x.uncNative).length,rowsWithNativeMismatch:rr.filter(x=>x.mismatchNative).length,nativeDefectPositions:rr.reduce((n,x)=>n+x.defects,0),nativeMismatchPositionsIgnoringUncertainty:rr.reduce((n,x)=>n+x.mismatchNative,0),nativeUncertaintyPositions:rr.reduce((n,x)=>n+x.uncNative,0),outsideNativeUncertaintyPositions:rr.reduce((n,x)=>n+x.outNonNative,0)};
}
const result={scope:'T406 frozen independently reviewed original TRAIN rows only; no labels changed',parity:{rows:parity,qualified:certified,joint},rows:rowSummary(rowRecords),tasks:{}};
for(const t of ['S','L','joint']){
 const rr=records.filter(x=>x.task===t),s={overall:sum(rr),byRawUTF16Length:by(rr,'rowLen'),byOriginalBoundary:by(rr,'old'),byAnonymousSource:by(rr,'src')};
 if(t!=='joint')s.byOriginalSpanUTF16Length=by(rr,'span');
 const tr={};for(const x of rr)if(x.agreed!==null){const key=x.old+'->'+x.agreed;(tr[key]??=[]).push(x)}
 s.consensusKnownTransitionCounts=Object.fromEntries(Object.entries(tr).map(([k,v])=>[k,v.length]));result.tasks[t]=s;
}
result.rowsByLength=Object.fromEntries([...new Set(rowRecords.map(x=>x.rowLen))].map(k=>[k,rowSummary(rowRecords.filter(x=>x.rowLen===k))]));
result.rowsByAnonymousSource=Object.fromEntries([...new Set(rowRecords.map(x=>x.src))].map(k=>[k,rowSummary(rowRecords.filter(x=>x.src===k))]));
fs.writeFileSync('result-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({parity:result.parity,rows:result.rows,tasks:Object.fromEntries(Object.entries(result.tasks).map(([k,v])=>[k,{overall:v.overall,byOriginal:v.byOriginalBoundary,consensusTransitions:v.consensusKnownTransitionCounts}]))},null,2));
