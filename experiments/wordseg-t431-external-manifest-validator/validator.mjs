const SCHEMA='T431-external-manifest-v2',RES='T431-reservations-v1';
const roles=['TRAIN','retired','official','other-eval'];
const licenses=new Set(['CC0-1.0','CC-BY-2.0','CC-BY-2.5','CC-BY-3.0','CC-BY-4.0','CC-BY-SA-2.0','CC-BY-SA-2.5','CC-BY-SA-3.0','CC-BY-SA-4.0','public-domain','MIT','Apache-2.0','BSD-2-Clause','BSD-3-Clause']);
const attestKeys=['coarsestIdentityVerified','rawVetoSealed','exactNearVetoVerified','qualityPolicyFrozen','roleFrozenBeforeReview','noReplacementAfterVeto','sourceRightsVerified','originalHumanVerified','evalOnly'];
class Invalid extends Error { constructor(code){super(code);this.code=code;} }
const need=(p,code)=>{if(!p)throw new Invalid(code)};
function fields(o,keys,code){need(o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null),code);const got=Reflect.ownKeys(o);need(got.length===keys.length&&keys.every(k=>Object.hasOwn(o,k))&&got.every(k=>typeof k==='string'&&keys.includes(k)),code);for(const k of keys){const d=Object.getOwnPropertyDescriptor(o,k);need(d.enumerable&&Object.hasOwn(d,'value'),code)}}
function arr(a,code){need(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype,code);need(a.length<=1000000,code);for(let i=0;i<a.length;i++)need(Object.hasOwn(a,i),code);need(Object.keys(a).length===a.length,code);return a}
const key=(x,code)=>need(typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x),code);
const keyFields=(o,ks,c)=>ks.forEach(k=>key(o[k],c));
const yes=(o,ks,c)=>ks.forEach(k=>need(o[k]===true,c));
const bool=(x,c)=>need(typeof x==='boolean',c);
const nat=(x,c)=>need(Number.isSafeInteger(x)&&x>=0,c);
function plus(a,b){const c=a+b;need(Number.isSafeInteger(c)&&c>=0,'integer_overflow');return c}
function url(x,code){need(typeof x==='string'&&x.length<=2048&&!/\s/u.test(x),code);let u;try{u=new URL(x)}catch{throw new Invalid(code)}need(u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password&&!u.hash&&u.toString()===x,code)}
function unique(m,k,v,c){need(!m.has(k),c);m.set(k,v)}
function stable(m,k,v,c){if(m.has(k))need(m.get(k)===v,c);else m.set(k,v)}
function keyset(xs,c){const s=new Set;for(const x of arr(xs,c)){key(x,c);need(!s.has(x),c);s.add(x)}need(s.size>0,c);return s}
function register(r){
 fields(r,['schemaVersion','reservationKey','completeVerified','sets'],'reservation_schema');need(r.schemaVersion===RES,'reservation_version');key(r.reservationKey,'reservation_key');need(r.completeVerified===true,'reservation_incomplete');
 const rr=new Set,blocked={publisher:new Set,family:new Set,root:new Set};
 for(const s of arr(r.sets,'reservation_sets')){
  fields(s,['role','publisherKeys','familyKeys','rootKeys'],'reservation_set_schema');need(roles.includes(s.role)&&!rr.has(s.role),'reservation_roles');rr.add(s.role);
  for(const [n,k]of [['publisher','publisherKeys'],['family','familyKeys'],['root','rootKeys']])for(const x of keyset(s[k],'reservation_keys'))blocked[n].add(x);
 }
 need(rr.size===roles.length,'reservation_roles');return blocked;
}
function counter(){return {rows:0,strict:0,roots:new Set,strictRoots:new Set,oov:0,short:0,abbr:0}}
function add(q,root,counts){q.rows=plus(q.rows,1);q.roots.add(root);if(counts){q.strict=plus(q.strict,1);q.strictRoots.add(root);q.oov=plus(q.oov,counts.longThaiRawOOVGold);q.short=plus(q.short,counts.shortGold);q.abbr=plus(q.abbr,counts.nativeAbbrControlGold)}}
function get(m,k){if(!m.has(k))m.set(k,counter());return m.get(k)}
function minimum(cs,fn){return cs.length?Math.min(...cs.map(fn)):0}
function setReport(q,stage){
 const p=[...q.publishers.values()],d=[...q.domains.values()],c=q.total;
 const rawGates={rowRange:c.rows>=600&&c.rows<=1000,publisherMin:p.length>=3,domainMin:d.length>=3,publisherRows:p.every(x=>x.rows>=100),domainRows:d.every(x=>x.rows>=100),publisherRoots:p.every(x=>x.roots.size>=40),domainRoots:d.every(x=>x.roots.size>=40),publisherShare:p.every(x=>2*x.rows<=c.rows),rootCap:[...q.rootCounts.values()].every(x=>x<=3)};
 const reviewGates=stage==='reviewed'?{strictRows:c.strict>=400,strictRoots:c.strictRoots.size>=150,publisherStrictRows:p.every(x=>x.strict>=80),domainStrictRows:d.every(x=>x.strict>=80),publisherStrictRoots:p.every(x=>x.strictRoots.size>=30),domainStrictRoots:d.every(x=>x.strictRoots.size>=30),publisherOOV:p.every(x=>x.oov>=100),domainOOV:d.every(x=>x.oov>=100),publisherShort:p.every(x=>x.short>0),domainShort:d.every(x=>x.short>0),nativeAbbrSupport:c.abbr>0}:null;
 const rawReady=Object.values(rawGates).every(Boolean),reviewedReady=rawReady&&reviewGates!==null&&Object.values(reviewGates).every(Boolean);
 return {rawRows:c.rows,rawRoots:c.roots.size,publishers:p.length,domains:d.length,strictRows:c.strict,strictRoots:c.strictRoots.size,longThaiRawOOVGold:c.oov,shortGold:c.short,nativeAbbrControlGold:c.abbr,minRawRowsPublisher:minimum(p,x=>x.rows),minRawRowsDomain:minimum(d,x=>x.rows),minRawRootsPublisher:minimum(p,x=>x.roots.size),minRawRootsDomain:minimum(d,x=>x.roots.size),maxPublisherSharePct:c.rows?100*Math.max(...p.map(x=>x.rows))/c.rows:0,minStrictRowsPublisher:minimum(p,x=>x.strict),minStrictRowsDomain:minimum(d,x=>x.strict),minStrictRootsPublisher:minimum(p,x=>x.strictRoots.size),minStrictRootsDomain:minimum(d,x=>x.strictRoots.size),minOOVPublisher:minimum(p,x=>x.oov),minOOVDomain:minimum(d,x=>x.oov),minShortPublisher:minimum(p,x=>x.short),minShortDomain:minimum(d,x=>x.short),rawGates,reviewGates,rawReady,reviewedReady};
}
function implementation(m,r){
 const reserved=register(r);
 fields(m,['schemaVersion','stage','allocationKey','reservationKey','oovUniverseKey','attestations','sources','documents','reviewers','rows'],'manifest_schema');
 need(m.schemaVersion===SCHEMA,'manifest_version');need(['raw','reviewed'].includes(m.stage),'stage');keyFields(m,['allocationKey','reservationKey','oovUniverseKey'],'manifest_key');need(m.reservationKey===r.reservationKey,'reservation_link');
 fields(m.attestations,attestKeys,'attestation_schema');yes(m.attestations,attestKeys,'attestation_failed');
 const sources=new Map,docs=new Map,rev=new Map,rows=new Map,sourceUse=new Set,docUse=new Set,reviewUse=new Set,familyRole=new Map,publisherRole=new Map,rootRole=new Map,familyPublisher=new Map,docURLVersion=new Map,rootSource=new Map,docURLIdentity=new Map,sourceURLIdentity=new Map,calibrationReceipts=new Map;
 for(const s of arr(m.sources,'sources_schema')){
  fields(s,['sourceKey','set','familyKey','publisherKey','domainKey','canonicalURL','versionKey','licenseId','rightsEvidenceKey','provenanceEvidenceKey','attributionEvidenceKey','textRightsVerified','originalHumanVerified'],'source_schema');
  keyFields(s,['sourceKey','familyKey','publisherKey','domainKey','versionKey','rightsEvidenceKey','provenanceEvidenceKey','attributionEvidenceKey'],'source_key');
  need(['A','B'].includes(s.set),'source_role');url(s.canonicalURL,'source_url');need(licenses.has(s.licenseId),'source_license');yes(s,['textRightsVerified','originalHumanVerified'],'source_rights_origin');
  need(!reserved.publisher.has(s.publisherKey)&&!reserved.family.has(s.familyKey),'reserved_source');
  unique(sources,s.sourceKey,s,'source_duplicate');stable(sourceURLIdentity,s.canonicalURL,JSON.stringify([s.familyKey,s.publisherKey,s.set]),'source_url_identity_conflict');stable(familyRole,s.familyKey,s.set,'cross_family');stable(publisherRole,s.publisherKey,s.set,'cross_publisher');stable(familyPublisher,s.familyKey,s.publisherKey,'family_publisher_conflict');
 }
 for(const d of arr(m.documents,'documents_schema')){
  fields(d,['documentKey','sourceKey','rootKey','canonicalURL','versionKey','licenseId','rightsEvidenceKey','provenanceEvidenceKey','attributionEvidenceKey','originalHumanVerified','textRightsVerified','readbackVerified'],'document_schema');
  keyFields(d,['documentKey','sourceKey','rootKey','versionKey','rightsEvidenceKey','provenanceEvidenceKey','attributionEvidenceKey'],'document_key');url(d.canonicalURL,'document_url');need(licenses.has(d.licenseId),'document_license');yes(d,['originalHumanVerified','textRightsVerified','readbackVerified'],'document_rights_origin_readback');
  const s=sources.get(d.sourceKey);need(!!s,'document_source');need(!reserved.root.has(d.rootKey),'reserved_root');
  unique(docs,d.documentKey,d,'document_duplicate');unique(docURLVersion,JSON.stringify([d.canonicalURL,d.versionKey]),d.documentKey,'document_version_duplicate');
  stable(docURLIdentity,d.canonicalURL,d.rootKey,'document_url_root_conflict');stable(rootRole,d.rootKey,s.set,'cross_root');stable(rootSource,d.rootKey,s.sourceKey,'root_source_conflict');
 }
 for(const a of arr(m.reviewers,'reviewers_schema')){
  fields(a,['reviewerKey','calibrationReceiptKey','unseenPanel','calibrationPassed','independenceVerified','blindAccessVerified','jointPct','pairPct','stratumMinPct','allAnchorsExact','uncertainPct','shortSignedCutImbalance','longSignedCutImbalance'],'reviewer_schema');
  keyFields(a,['reviewerKey','calibrationReceiptKey'],'reviewer_key');yes(a,['unseenPanel','calibrationPassed','independenceVerified','blindAccessVerified','allAnchorsExact'],'calibration_attestation');
  for(const k of ['jointPct','pairPct','stratumMinPct','uncertainPct'])need(typeof a[k]==='number'&&Number.isFinite(a[k])&&a[k]>=0&&a[k]<=100,'calibration_metric');
  need(a.jointPct>=90&&a.pairPct>=80&&a.stratumMinPct>=75&&a.uncertainPct<=10,'calibration_gate');
  for(const k of ['shortSignedCutImbalance','longSignedCutImbalance'])need(Number.isSafeInteger(a[k])&&Math.abs(a[k])<=1,'calibration_direction');
  unique(rev,a.reviewerKey,a,'reviewer_duplicate');unique(calibrationReceipts,a.calibrationReceiptKey,a.reviewerKey,'calibration_receipt_duplicate');
 }
 need(m.stage!=='raw'||rev.size===0,'raw_has_reviewers');
 const groups={A:{total:counter(),publishers:new Map,domains:new Map,rootCounts:new Map},B:{total:counter(),publishers:new Map,domains:new Map,rootCounts:new Map}};
 for(const a of arr(m.rows,'rows_schema')){
  fields(a,['rowKey','documentKey','rawExactReadbackVerified','qualityVerified','overlapVetoPassed','reviewStatus','review'],'row_schema');
  keyFields(a,['rowKey','documentKey'],'row_key');yes(a,['rawExactReadbackVerified','qualityVerified','overlapVetoPassed'],'row_raw_gate');
  unique(rows,a.rowKey,a,'row_duplicate');const d=docs.get(a.documentKey);need(!!d,'row_document');const s=sources.get(d.sourceKey);docUse.add(a.documentKey);sourceUse.add(d.sourceKey);
  let counts=null;
  if(m.stage==='raw'){need(a.reviewStatus==='pending'&&a.review===null,'raw_has_reviews')}
  else{
   need(['strict','non-strict'].includes(a.reviewStatus),'review_status');
   const v=a.review;fields(v,['submissions','sameShort','sameLong','independentComparisonVerified','counts'],'review_schema');bool(v.sameShort,'review_agreement');bool(v.sameLong,'review_agreement');need(v.independentComparisonVerified===true,'review_comparison');
   const ss=arr(v.submissions,'review_submissions');need(ss.length===2,'review_dual');const who=new Set;
   for(const f of ss){
    fields(f,['reviewerKey','confidence','uncertaintyCount','legalNestedExactVerified'],'submission_schema');key(f.reviewerKey,'reviewer_key');need(rev.has(f.reviewerKey)&&!who.has(f.reviewerKey),'review_dual');who.add(f.reviewerKey);reviewUse.add(f.reviewerKey);
    need(['high','uncertain'].includes(f.confidence),'review_confidence');nat(f.uncertaintyCount,'review_uncertainty');bool(f.legalNestedExactVerified,'review_legal');
   }
   const strict=v.sameShort&&v.sameLong&&ss.every(f=>f.confidence==='high'&&f.uncertaintyCount===0&&f.legalNestedExactVerified===true);
   need(a.reviewStatus===(strict?'strict':'non-strict'),'review_status_mismatch');
   if(strict){
    fields(v.counts,['oovUniverseKey','countsReceiptKey','countsVerified','longThaiRawOOVGold','shortGold','nativeAbbrControlGold'],'counts_schema');
    keyFields(v.counts,['oovUniverseKey','countsReceiptKey'],'counts_key');need(v.counts.oovUniverseKey===m.oovUniverseKey,'oov_universe');need(v.counts.countsVerified===true,'counts_unverified');
    for(const k of ['longThaiRawOOVGold','shortGold','nativeAbbrControlGold'])nat(v.counts[k],'counts_integer');counts=v.counts;
   }else need(v.counts===null,'nonstrict_counts');
  }
  const g=groups[s.set];g.rootCounts.set(d.rootKey,plus(g.rootCounts.get(d.rootKey)||0,1));add(g.total,d.rootKey,counts);add(get(g.publishers,s.publisherKey),d.rootKey,counts);add(get(g.domains,s.domainKey),d.rootKey,counts);
 }
 need(sourceUse.size===sources.size&&docUse.size===docs.size,'unused_source_document');need(reviewUse.size===rev.size,'unused_reviewer');
 const sets={A:setReport(groups.A,m.stage),B:setReport(groups.B,m.stage)};
 const rawReady=sets.A.rawReady&&sets.B.rawReady,reviewedReady=sets.A.reviewedReady&&sets.B.reviewedReady;
 const failures={};for(const x of Object.values(sets)){for(const [k,v]of Object.entries(x.rawGates))if(!v)failures['raw_'+k]=(failures['raw_'+k]||0)+1;for(const [k,v]of Object.entries(x.reviewGates||{}))if(!v)failures['review_'+k]=(failures['review_'+k]||0)+1}
 return {schemaVersion:SCHEMA,stage:m.stage,structuralValid:true,rawReady,reviewedReady,ready:m.stage==='raw'?rawReady:reviewedReady,sets,failures,semanticEvidenceIndependentlyAttested:true,semanticEvidenceVerifiedByValidator:false,authorizesFitOrScoring:false};
}
export function validateManifest(manifest,reservations){
 try{return implementation(manifest,reservations)}
 catch(e){return {schemaVersion:SCHEMA,structuralValid:false,rawReady:false,reviewedReady:false,ready:false,failures:{[e instanceof Invalid?e.code:'invalid_input']:1},semanticEvidenceVerifiedByValidator:false,authorizesFitOrScoring:false}}
}
