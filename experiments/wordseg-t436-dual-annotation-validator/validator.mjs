import crypto from 'node:crypto';
const VERSION='T436-dual-annotation-v1',seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const atts=['frozenBeforeReview','reviewerAssignmentsIndependent','blindAccessVerified','roleSeparationVerified','rawOverlapVetoSealed'];
const coreReview=['id','reviewerId','shortTokens','longTokens','confidence','uncertaintyPositions'];
const extras=['shortUncertaintyPositions','longUncertaintyPositions'];
class Invalid extends Error{constructor(code){super(code);this.code=code;}}
const need=(p,c)=>{if(!p)throw new Invalid(c)};
function fields(o,ks,c){need(o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null),c);const a=Reflect.ownKeys(o);need(a.length===ks.length&&ks.every(k=>Object.hasOwn(o,k))&&a.every(k=>typeof k==='string'&&ks.includes(k)),c);for(const k of ks){const d=Object.getOwnPropertyDescriptor(o,k);need(d.enumerable&&Object.hasOwn(d,'value'),c)}}
function arr(x,c){need(Array.isArray(x)&&Object.getPrototypeOf(x)===Array.prototype&&x.length<=1000000,c);need(Object.keys(x).length===x.length,c);for(let i=0;i<x.length;i++)need(Object.hasOwn(x,i),c);return x}
const key=(x,c)=>need(typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x),c);
const same=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
const sha=text=>crypto.createHash('sha256').update(text,'utf8').digest('hex');
function wellFormed(s){if(typeof s!=='string')return false;for(let i=0;i<s.length;i++){const n=s.charCodeAt(i);if(n>=0xd800&&n<=0xdbff){if(i+1===s.length)return false;const m=s.charCodeAt(++i);if(m<0xdc00||m>0xdfff)return false;}else if(n>=0xdc00&&n<=0xdfff)return false;}return true;}
export function textDigest(text){need(wellFormed(text)&&text.length>0,'raw_malformed');return sha(text)}
function legal(text){
 const E=[...seg.segment(text)].map(x=>x.index),safe=new Set();
 for(const at of E)if(at>0&&at<text.length&&!/[เแโใไ]/u.test(text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(text[at])&&!(/\s/u.test(text[at-1])&&/\s/u.test(text[at])))safe.add(at);
 return safe;
}
function offsets(x,g,c){const a=arr(x,c);let prev=0;for(const at of a){need(Number.isSafeInteger(at)&&at>prev&&g.has(at),c);prev=at;}return a;}
function tokenCuts(ts,text,g){
 arr(ts,'token_array');need(ts.length>0,'token_array');
 let n=0,prevWS=false;const cuts=new Set();
 for(const t of ts){
  need(typeof t==='string'&&t.length>0,'token_empty');need(wellFormed(t),'token_malformed_utf16');
  const hasWS=/\s/u.test(t),ws=/^\s+$/u.test(t);
  need(!hasWS||ws,'whitespace_mixed');need(!(ws&&prevWS),'whitespace_split');prevWS=ws;
  // Exact raw code units at this offset, then boundary checks; never normalize.
  need(text.slice(n,n+t.length)===t,'reconstruction');n+=t.length;
  if(n<text.length){need(g.has(n),'illegal_cut');cuts.add(n)}
 }
 need(n===text.length,'reconstruction');return cuts;
}
function reviewSchema(r){
 const optional=Object.hasOwn(r??{},extras[0])||Object.hasOwn(r??{},extras[1]);
 fields(r,optional?coreReview.concat(extras):coreReview,'review_schema');
 key(r.id,'review_id');key(r.reviewerId,'reviewer_id');return optional;
}
function reviewContent(r,text,g,optional){
 try {
  need(['high','uncertain'].includes(r.confidence),'confidence_invalid');
  const S=tokenCuts(r.shortTokens,text,g),L=tokenCuts(r.longTokens,text,g);
  need([...L].every(p=>S.has(p)),'non_nested');
  const u=offsets(r.uncertaintyPositions,g,'uncertainty_offsets');
  if(optional){const a=offsets(r.shortUncertaintyPositions,g,'task_uncertainty_offsets'),b=offsets(r.longUncertaintyPositions,g,'task_uncertainty_offsets');const both=[...new Set([...a,...b])].sort((x,y)=>x-y);need(same(u,both),'uncertainty_union')}
  need(r.confidence!=='high'||u.length===0,'high_with_uncertainty');
  need(r.confidence!=='uncertain'||u.length>0,'unlocalized_uncertainty');
  return {ok:true,S,L,u,confidence:r.confidence,shortTokens:r.shortTokens,longTokens:r.longTokens}
 }catch(e){return {ok:false,reason:e instanceof Invalid?e.code:'review_content_invalid'}}
}
function nearestMask(g,p,out){
 if(!g.length)return;let lo=0,hi=g.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(g[mid]<p)lo=mid+1;else hi=mid}
 const ix=[],left=lo-1,right=lo;
 if(left>=0&&right<g.length){const l=p-g[left],r=g[right]-p;if(l<=r)ix.push(left);if(r<=l)ix.push(right);}
 else if(left>=0)ix.push(left);else ix.push(right);
 for(const i of ix)for(const j of [i-1,i,i+1])if(j>=0&&j<g.length)out.add(g[j]);
}
function agreed(a,b,p){return a.S.has(p)===b.S.has(p)&&a.L.has(p)===b.L.has(p)}
function label(a,p){return {offset:p,S:+a.S.has(p),L:+a.L.has(p)}}
function plus(a,b){const v=a+b;need(Number.isSafeInteger(v)&&v>=0,'integer_overflow');return v;}
function implementation(m,raw,revs){
 fields(m,['schemaVersion','allocationKey','attestations','allowPartialTrain','reviewerIds','rows'],'manifest_schema');need(m.schemaVersion===VERSION,'manifest_version');key(m.allocationKey,'allocation_key');fields(m.attestations,atts,'attestation_schema');need(atts.every(k=>m.attestations[k]===true),'attestation_failed');need(typeof m.allowPartialTrain==='boolean','partial_policy');
 const registry=new Set,expected=new Map,hashes=new Set,used=new Set;
 for(const k of arr(m.reviewerIds,'reviewer_registry')){key(k,'reviewer_id');need(!registry.has(k),'reviewer_registry_duplicate');registry.add(k)}
 need(registry.size>=2,'reviewer_registry_min');
 for(const x of arr(m.rows,'manifest_rows')){
  fields(x,['id','textSha256','role','reviewerIds','learnablePositions'],'manifest_row_schema');key(x.id,'row_id');need(!expected.has(x.id),'manifest_row_duplicate');need(typeof x.textSha256==='string'&&/^[a-f0-9]{64}$/.test(x.textSha256),'text_hash');need(!hashes.has(x.textSha256),'duplicate_raw_hash');hashes.add(x.textSha256);
  need(['TRAIN','EVAL'].includes(x.role),'row_role');const rs=arr(x.reviewerIds,'assignment_schema');need(rs.length===2&&rs[0]!==rs[1]&&rs.every(k=>registry.has(k)),'assignment_reviewers');for(const k of rs)used.add(k);
  arr(x.learnablePositions,'learnable_schema');need(x.role==='TRAIN'||x.learnablePositions.length===0,'eval_learnable_nonempty');expected.set(x.id,x);
 }
 need(expected.size>0,'manifest_empty');need(used.size===registry.size,'unused_reviewer');
 const texts=new Map;
 for(const r of arr(raw,'raw_schema')){
  fields(r,['id','text'],'raw_row_schema');key(r.id,'row_id');need(expected.has(r.id)&&!texts.has(r.id),'raw_membership');need(wellFormed(r.text)&&r.text.length>0,'raw_malformed');need(sha(r.text)===expected.get(r.id).textSha256,'raw_hash_mismatch');const g=legal(r.text),lp=offsets(expected.get(r.id).learnablePositions,g,'learnable_offsets');need(lp.every(p=>!(/\s/u.test(r.text[p-1])||/\s/u.test(r.text[p]))),'learnable_whitespace_edge');texts.set(r.id,{text:r.text,g,lp});
 }
 need(texts.size===expected.size,'raw_missing');
 const reviews=new Map;
 for(const r of arr(revs,'reviews_schema')){
  const optional=reviewSchema(r),x=expected.get(r.id);need(!!x&&x.reviewerIds.includes(r.reviewerId),'review_membership');
  let set=reviews.get(r.id);if(!set)reviews.set(r.id,set=new Map);need(!set.has(r.reviewerId),'review_duplicate');set.set(r.reviewerId,{r,optional});
 }
 need(reviews.size===expected.size&&[...reviews.values()].every(x=>x.size===2),'review_missing');
 const privateResults={strictEval:[],strictTrain:[],partialTrain:[],quarantine:[]};
 const a={schemaVersion:VERSION,structuralValid:true,ready:true,authorizesTrainingOrScoring:false,semanticCorrectnessVerifiedByValidator:false,independenceAttestedNotVerified:true,unicodeVersion:process.versions.unicode,icuVersion:process.versions.icu,rawRows:expected.size,trainRows:0,evalRows:0,strictEvalRows:0,strictTrainRows:0,partialTrainRows:0,partialEligiblePositions:0,partialTrustedPositions:0,partialMaskedPositions:0,quarantinedRows:0,quarantinedTrainRows:0,quarantinedEvalRows:0,reasons:{}};
 function quarantine(id,role,reason){privateResults.quarantine.push({id,role,reason});a.quarantinedRows++;if(role==='TRAIN')a.quarantinedTrainRows++;else a.quarantinedEvalRows++;a.reasons[reason]=(a.reasons[reason]||0)+1;}
 // Deterministic private order by frozen manifest key ordering, not review or raw arrival.
 for(const id of [...expected.keys()].sort()){
  const x=expected.get(id),{text,g,lp}=texts.get(id);if(x.role==='TRAIN')a.trainRows++;else a.evalRows++;
  const [A,B]=x.reviewerIds.map(k=>{const z=reviews.get(id).get(k);return reviewContent(z.r,text,g,z.optional)});
  if(!A.ok||!B.ok){const rs=[A,B].filter(z=>!z.ok).map(z=>z.reason).sort();quarantine(id,x.role,rs[0]);continue}
  const strict=A.confidence==='high'&&B.confidence==='high'&&same(A.shortTokens,B.shortTokens)&&same(A.longTokens,B.longTokens);
  if(strict){const record={id,text,shortTokens:[...A.shortTokens],longTokens:[...A.longTokens],confidence:'high'};if(x.role==='EVAL'){privateResults.strictEval.push(record);a.strictEvalRows++}else{privateResults.strictTrain.push({...record,role:'TRAIN',trustedPositions:lp.map(p=>label(A,p))});a.strictTrainRows++}continue;}
  if(x.role==='EVAL'){quarantine(id,x.role,'eval_nonstrict');continue}
  if(!m.allowPartialTrain){quarantine(id,x.role,'partial_disabled');continue}
  const uncertain=new Set([...A.u,...B.u]);for(const p of g)if(!agreed(A,B,p))uncertain.add(p);
  need(uncertain.size>0,'nonstrict_without_dispute');
  const mask=new Set;for(const p of uncertain)nearestMask(lp,p,mask);
  const keep=lp.filter(p=>!mask.has(p));
  need(keep.every(p=>agreed(A,B,p)),'internal_consensus_failure');
  if(keep.length<8||lp.length===0||keep.length*5<lp.length*3){quarantine(id,x.role,'partial_low_coverage');continue}
  const maskedPositions=[...mask].sort((p,q)=>p-q);
  need(maskedPositions.length+keep.length===lp.length,'mask_partition_failure');
  privateResults.partialTrain.push({id,text,role:'TRAIN',partialOnly:true,maskedPositions,trustedPositions:keep.map(p=>label(A,p)),coverage:{eligible:lp.length,retained:keep.length}});
  a.partialTrainRows++;a.partialEligiblePositions=plus(a.partialEligiblePositions,lp.length);a.partialTrustedPositions=plus(a.partialTrustedPositions,keep.length);a.partialMaskedPositions=plus(a.partialMaskedPositions,maskedPositions.length);
 }
 need(a.strictEvalRows+a.strictTrainRows+a.partialTrainRows+a.quarantinedRows===a.rawRows,'inventory_partition_failure');
 return {aggregate:a,privateResults};
}
export function validateDualAnnotations(manifest,rawRows,reviewRows){
 try{return implementation(manifest,rawRows,reviewRows)}
 catch(e){return {aggregate:{schemaVersion:VERSION,structuralValid:false,ready:false,authorizesTrainingOrScoring:false,semanticCorrectnessVerifiedByValidator:false,failures:{[e instanceof Invalid?e.code:'invalid_input']:1}},privateResults:null}}
}
