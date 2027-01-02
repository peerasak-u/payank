import fs from'node:fs';import path from'node:path';
import{initialSpans,retained,roleAgreement}from './projection.mjs';import{validateRef,targetFactor}from './validate.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
function unique(xs,label){const m=new Map();for(const r of xs){if(!r.id||m.has(r.id))throw Error('duplicate/missing id: '+label);m.set(r.id,r)}return m}
const roleNames=['owner','relationship','dotFunction'];
function counter(){return{rows:0,dualHigh:0,sameType:0,visible:0,sameProjection:0,agreed:0,unknown:0,uncertain:0,missing:0,ineligible:0}}
function freshCounts(){return{nonQuarantined:0,eligibleRows:0,primaryAgreed:0,dotDenominator:0,dotAgreed:0,dotExplicitAttachedNegative:0,dotExplicitLiteralNegative:0,dotDualVisibleAttachedNegative:0,dotDualVisibleLiteralNegative:0,dotMixedVisible:0,dotUnknownBoth:0,roles:Object.fromEntries(roleNames.map(x=>[x,counter()]))}}
function isKnown(r){return !!r&&r.type!=='unknown'}
function countRole(c,a,b,agreement,eligible){c.rows++;c.missing+=!a||!b;c.unknown+=a?.type==='unknown'||b?.type==='unknown';c.uncertain+=a?.confidence==='uncertain'||b?.confidence==='uncertain';if(!eligible)c.ineligible++;
 if(!agreement)return;for(const k of ['dualHigh','sameType','visible','sameProjection'])c[k]+=agreement[k];c.agreed+=eligible&&agreement.agreed;
}
function calc(entries,counts){
 for(const d of entries){
  if(d.quarantined)continue;counts.nonQuarantined++;counts.eligibleRows+=d.pairEligible;
  for(const name of roleNames)countRole(counts.roles[name],d.author?.[name],d.reviewer?.[name],d.role[name],d.pairEligible);
  counts.primaryAgreed+=d.pairEligible&&d.role.owner?.agreed&&d.role.relationship?.agreed?1:0;
  const a=d.author?.dotFunction,b=d.reviewer?.dotFunction,explicit=isKnown(a)||isKnown(b),g=d.role.dotFunction;
  counts.dotDenominator+=explicit;counts.dotUnknownBoth+=a?.type==='unknown'&&b?.type==='unknown';
  counts.dotAgreed+=explicit&&d.pairEligible&&g?.agreed?1:0;
  if(!d.y&&a&&b&&a.type===b.type&&a.confidence==='high'&&b.confidence==='high'&&d.pairEligible){
   if(a.type==='attached')counts.dotExplicitAttachedNegative++;
   if(a.type==='literal')counts.dotExplicitLiteralNegative++;
   if(g?.agreed){if(a.type==='attached')counts.dotDualVisibleAttachedNegative++;if(a.type==='literal')counts.dotDualVisibleLiteralNegative++;if(a.type==='mixed')counts.dotMixedVisible++}
  }
 }
 counts.primaryRate=counts.nonQuarantined?counts.primaryAgreed/counts.nonQuarantined:0;
 counts.dotRate=counts.dotDenominator?counts.dotAgreed/counts.dotDenominator:0;
 return counts;
}
function groupPairs(entries){
 const pairs=new Map(),parent=new Map(),links=new Map();
 function find(a){let b=parent.get(a);if(a!==b){b=find(b);parent.set(a,b)}return b}
 function union(a,b){a=find(a);b=find(b);if(a!==b){if(a>b)[a,b]=[b,a];parent.set(b,a)}}
 for(const d of entries){
  if(!d.family)continue;const p=pairs.get(d.family)??[];p.push(d);pairs.set(d.family,p);if(!parent.has(d.family))parent.set(d.family,d.family);
  for(const link of [d.target?('code:'+d.target):null,d.meta.templateFamily?('template:'+d.cohort+':'+d.meta.templateFamily):null,d.meta.sourceRoot?('root:'+d.cohort+':'+d.meta.sourceRoot):null].filter(Boolean)){if(links.has(link))union(d.family,links.get(link));else links.set(link,d.family)}
 }
 let valid=0,eligible=0,quarantined=0,malformed=0,failed=0;const byCohort={};
 for(const [key,p]of pairs){
  const ok=p.length===2&&p.every(x=>x.y!==null)&&p[0].y!==p[1].y&&p[0].target===p[1].target&&p[0].target!==null;
  if(!ok){malformed++;continue}
  valid++;const c=byCohort[p[0].cohort]??={generatedPairs:0,eligiblePairs:0,quarantinedPairs:0,failedPairs:0};c.generatedPairs++;
  if(p.some(x=>x.quarantined)){quarantined++;c.quarantinedPairs++;continue}
  if(p.every(x=>x.factor?.eligible)){eligible++;c.eligiblePairs++;for(const x of p)x.pairEligible=true}
  else{failed++;c.failedPairs++}
 }
 for(const d of entries)if(d.family)d.coarsestGroup=find(d.family);
 return{validGeneratedPairs:valid,eligiblePairs:eligible,quarantinedPairs:quarantined,failedPairs:failed,malformedPairs:malformed,rowsWithoutFamily:entries.filter(x=>!x.family).length,coarsestGroups:new Set(entries.map(x=>x.coarsestGroup).filter(Boolean)).size,byCohort}
}
export async function audit({raw,author,reviewer,meta=[],quarantine=[],pretoken}){
 const R=unique(raw,'raw'),A=unique(author,'author'),B=unique(reviewer,'blind reviewer'),M=unique(meta,'metadata'),Q=new Set(quarantine);
 if([...Q].some(id=>!R.has(id))||[...A.keys(),...B.keys(),...M.keys()].some(id=>!R.has(id)))throw Error('references or quarantine outside raw inventory');
 const entries=[],duplicateRaw=new Set(),seen=new Set();
 for(const r of raw){
  if(typeof r.text!=='string')throw Error('raw text');if(seen.has(r.text))duplicateRaw.add(r.id);seen.add(r.text);
  const a=A.get(r.id),b=B.get(r.id),coverage=M.get(r.id),m={...(a||{})};
  // Coverage metadata is independently collected raw-only before review, never overrides roles/target/pair.
  m.authoredDistantContext=typeof a?.distantContext==='boolean'?a.distantContext:typeof a?.distant==='boolean'?a.distant:typeof coverage?.authoredDistantContext==='boolean'?coverage.authoredDistantContext:null;
  const validCoverage=coverage?.source==='independent blind coverage annotation'&&['dialogue','admin','instructions','explanation','other'].includes(coverage.discourseStyle)&&typeof coverage.distantContext==='boolean';
  m.coverageVerified=validCoverage;m.coverageStyle=validCoverage?coverage.discourseStyle:null;m.coverageDistant=validCoverage?coverage.distantContext:null;
  const s=m.targetStart,e=m.targetEnd,y=[true,false,1,0,'true','false'].includes(m.targetWhole)?+(m.targetWhole===true||m.targetWhole===1||m.targetWhole==='true'):null;
  const family=m.cohort!=null&&m.pairFamily!=null?String(m.cohort)+':'+String(m.pairFamily):null;
  const d={id:r.id,text:r.text,author:a,reviewer:b,meta:m,cohort:m.cohort!=null?String(m.cohort):'unknown',family,target:null,y,quarantined:Q.has(r.id),pairEligible:false,factor:null,role:{},reason:null};
  entries.push(d);
  if(!Number.isInteger(s)||!Number.isInteger(e)||s<0||e>r.text.length||s>=e||y===null){d.reason='missing target metadata';continue}
  d.target=r.text.slice(s,e);if(d.quarantined)continue;
  if(initialSpans(r.text).length!==1||!initialSpans(r.text).some(([u,v])=>u===s&&v===e)){d.reason='ineligible target';continue}
  if(!a||!b){d.reason='missing independent decision';continue}
  let ar,br;
  try{ar=validateRef(r.text,a,s,e);br=validateRef(r.text,b,s,e)}catch(err){d.reason='invalid reference';continue}
  d.factor=targetFactor(r.text,ar,br,s,e,y);if(!d.factor.eligible)d.reason=d.factor.reason;
  let units;try{units=retained(r.text,s,e,await pretoken(r.text))}catch(err){throw Error('pretoken provider failed; cannot certify audit')}
  for(const name of roleNames)d.role[name]=roleAgreement(r.text,a[name],b[name],units);
 }
 const groups=groupPairs(entries),total=calc(entries,freshCounts()),byCohort={};
 for(const cohort of new Set(entries.map(x=>x.cohort))){
  const rr=entries.filter(x=>x.cohort===cohort),s=calc(rr,freshCounts());
  const generated=groups.byCohort[cohort]?.generatedPairs||0;
  const styles=new Set(rr.filter(d=>d.meta.coverageVerified).map(d=>d.meta.coverageStyle));
  const coverageVerified=rr.filter(d=>d.meta.coverageVerified).length,authoredDistanceAvailable=rr.filter(d=>typeof d.meta.authoredDistantContext==='boolean').length,authoredDistant=rr.filter(d=>d.meta.authoredDistantContext===true).length;
  let distant=rr.filter(d=>d.meta.coverageDistant===true).length,pre=0,post=0,dualPre=0,dualPost=0;
  for(const d of rr){const a=d.author?.relationship?.spans||[],b=d.reviewer?.relationship?.spans||[],s=d.meta.targetStart,e=d.meta.targetEnd;
   const ap=a.some(([u,v])=>v<=s),aq=a.some(([u,v])=>u>=e),bp=b.some(([u,v])=>v<=s),bq=b.some(([u,v])=>u>=e);
   pre+=ap;post+=aq;dualPre+=d.pairEligible&&d.role.relationship?.agreed&&ap&&bp?1:0;dualPost+=d.pairEligible&&d.role.relationship?.agreed&&aq&&bq?1:0;
  }
  byCohort[cohort]={...s,generatedPairs:generated,styles:[...styles].sort(),distinctStyles:styles.size,coverageVerified,coverageRequired:rr.length,distantIndependent:distant,authoredDistanceAvailable,authoredDistant,authorRelationPre:pre,authorRelationPost:post,dualVisibleRelationPre:dualPre,dualVisibleRelationPost:dualPost,diversityPass:generated>=30&&coverageVerified===rr.length&&styles.size>=3&&distant>=10&&pre>0&&post>0};
 }
 const reasons={};for(const d of entries)if(!d.quarantined&&d.reason)reasons[d.reason]=(reasons[d.reason]||0)+1;
 const retainedRaw=entries.filter(x=>!x.quarantined).map(x=>x.text);const duplicateNonQuarantined=retainedRaw.length-new Set(retainedRaw).size;
 const gates={generation:groups.validGeneratedPairs>=60&&Object.keys(byCohort).length>=2&&groups.malformedPairs===0&&groups.rowsWithoutFamily===0,primary:total.primaryRate>=.8,dot:total.dotRate>=.8,dotSupport:total.dotDualVisibleAttachedNegative>=20&&total.dotDualVisibleLiteralNegative>=15,diversity:Object.values(byCohort).every(x=>x.diversityPass),overlap:duplicateNonQuarantined===0};
 return{aggregate:{scope:'Data-only T397 role readiness; fixed reference pretoken projection, no score',rawRows:raw.length,quarantinedRows:Q.size,duplicateNonQuarantined,groups,total,byCohort,failReasons:reasons,gates,gate:Object.values(gates).every(Boolean)},privateEntries:entries};
}
async function main(){
 const [specFile,seal]=process.argv.slice(2);if(seal!=='sealed-independent-review' || !specFile)throw Error('Run only after root freeze: node audit.mjs INPUT_SPEC sealed-independent-review');
 const spec=JSON.parse(fs.readFileSync(specFile,'utf8'));
 if(spec.pretokenReference!=='T342-rounded-fold0')throw Error('pretoken reference not frozen');
 const{pretoken}=await import('./pretoken-provider.mjs');
 const result=await audit({raw:read(spec.raw),author:read(spec.author),reviewer:spec.reviewFiles.flatMap(read),meta:spec.metadata?read(spec.metadata):[],quarantine:JSON.parse(fs.readFileSync(spec.quarantine)),pretoken});
 fs.writeFileSync('consensus-aggregate.json',JSON.stringify(result.aggregate,null,2)+'\n',{flag:'wx'});console.log(result.aggregate);
 // Persist restricted diagnostics only. No fit labels or public source data.
 fs.writeFileSync('role-diagnostics-private.jsonl',result.privateEntries.map(d=>JSON.stringify({id:d.id,family:d.family,coarsestGroup:d.coarsestGroup,quarantined:d.quarantined,pairEligible:d.pairEligible,reason:d.reason,factor:d.factor,role:d.role})).join('\n')+'\n',{flag:'wx'});
 if(!result.aggregate.gate)process.exitCode=2;
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname))await main();
