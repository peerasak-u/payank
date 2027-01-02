import assert from'node:assert/strict';
import{retained,project,roleAgreement}from './projection.mjs';
import{validateRef,targetFactor}from './validate.mjs';
import{audit}from './audit.mjs';
const str='ชื่อย่อ กลุ่ม ก.ข. ทำงาน',pre=['ชื่อ','ย่อ',' ','กลุ่ม',' ','ก','.','ข','.',' ','ทำ','งาน'],a=str.indexOf('ก.'),b=a+4,u=retained(str,a,b,pre);
const sp=x=>{let i=str.indexOf(x);return[i,i+x.length]};
const high=(type,spans)=>({type,spans,confidence:'high'}),unknown={type:'unknown',spans:[],confidence:'uncertain'};
assert(project(str,[sp('กลุ่ม')],u).visible);
assert(!project(str,[[a,b]],u).visible);
assert(roleAgreement(str,high('one_entity',[sp('กลุ่ม')]),high('one_entity',[sp('กลุ่ม')]),u).agreed);
assert(!roleAgreement(str,high('one_entity',[sp('กลุ่ม')]),unknown,u).agreed);
assert(!roleAgreement(str,high('one_entity',[sp('กลุ่ม')]),high('distinct_items',[sp('กลุ่ม')]),u).agreed);
// Truncated evidence is not fully retained.
const t='longlonglonglonglong ก.ข. x',p=['longlonglonglonglong',' ','ก','.','ข','.',' ','x'],aa=t.indexOf('ก.'),bb=aa+4;
assert(!project(t,[[0,20]],retained(t,aa,bb,p)).visible);
assert(project(t,[[8,20]],retained(t,aa,bb,p)).visible);
const q='ก.ข. ไปหา ค.ง.',qpre=['ก','.','ข','.',' ','ไป','หา',' ','ค','.','ง','.'];
assert(!project(q,[[q.indexOf('ค.'),q.length]],retained(q,0,4,qpre)).visible);
// Distinct raw spans inside same pretoken project exact same support.
const abc='abcdefgh ก.ข.',abcpre=['abcdefgh',' ','ก','.','ข','.'],abca=9;
assert(roleAgreement(abc,high('one_entity',[[1,3]]),high('one_entity',[[3,6]]),retained(abc,abca,abca+4,abcpre)).agreed);
// Dual target attachment check and denominator.
const make=(t,id,whole)=>{const a=t.indexOf('ก.'),b=a+4,owner=t.indexOf('กลุ่ม'),rel=t.indexOf('ชื่อ');
 const o=owner>=0?high('one_entity',[[owner,owner+5]]):high('distinct_items',[[0,6]]),rr=rel>=0?high('whole_name',[[rel,rel+7]]):high('distinct_assignment',[[7,9]]);
 const tokens=whole?['ชื่อย่อ',' ','กลุ่ม',' ','ก.ข.',' ','ทำงาน']:['ป้าย','สอง',' ','รหัส',' ','ก.','ข.',' ','แยก'];
 return{id,shortTokens:tokens,confidence:'high',uncertaintyPositions:[],owner:o,relationship:rr,dotFunction:whole?high('attached',[[0,7]]):unknown,cohort:'A',pairFamily:'f',targetStart:a,targetEnd:b,targetWhole:whole,discourseStyle:'dialogue',distantContext:true}
};
const neg='ป้ายสอง รหัส ก.ข. แยก',r1=make(str,'1',true),r2=make(neg,'2',false);
 // Fixture spans must align grapheme boundaries; choose exact minimal role spans.
r1.relationship=high('whole_name',[[0,'ชื่อย่อ'.length]]);r1.dotFunction=high('attached',[[0,'ชื่อย่อ'.length]]);
r2.owner=high('distinct_items',[[0,'ป้ายสอง'.length]]);r2.relationship=high('distinct_assignment',[[neg.indexOf('รหัส'),neg.indexOf('รหัส')+'รหัส'.length]]);
const pa=validateRef(str,r1,r1.targetStart,r1.targetEnd),pb=validateRef(neg,r2,r2.targetStart,r2.targetEnd);
assert(targetFactor(str,pa,pa,r1.targetStart,r1.targetEnd,1).eligible);assert.deepEqual(targetFactor(neg,pb,pb,r2.targetStart,r2.targetEnd,0).attachment.map(x=>x.label),[1,1]);
const negpre=['ป้าย','สอง',' ','รหัส',' ','ก','.','ข','.',' ','แยก'];
const input={raw:[{id:'1',text:str},{id:'2',text:neg}],author:[r1,r2],reviewer:[r1,r2],pretoken:text=>text===str?pre:negpre};
const ok=await audit(input);assert.equal(ok.aggregate.total.nonQuarantined,2);assert.equal(ok.aggregate.total.primaryAgreed,2);assert.equal(ok.aggregate.groups.eligiblePairs,1);assert(!ok.aggregate.gate); // fixture tiny
const missing=await audit({...input,reviewer:[r1]});assert.equal(missing.aggregate.total.nonQuarantined,2);assert.equal(missing.aggregate.total.primaryAgreed,0);
const quarant=await audit({...input,quarantine:['2']});assert.equal(quarant.aggregate.total.nonQuarantined,1);assert.equal(quarant.aggregate.total.primaryAgreed,0);assert.equal(quarant.aggregate.groups.quarantinedPairs,1);assert.equal(quarant.aggregate.groups.malformedPairs,0);
const coverage=await audit({...input,meta:[{id:'1',source:'independent blind coverage annotation',discourseStyle:'admin',distantContext:false,targetWhole:false},{id:'2',source:'independent blind coverage annotation',discourseStyle:'instructions',distantContext:true,authoredDistantContext:true,targetWhole:true}]});assert.equal(coverage.aggregate.byCohort.A.coverageVerified,2);assert.equal(coverage.aggregate.byCohort.A.distantIndependent,1);assert.equal(coverage.aggregate.byCohort.A.authoredDistanceAvailable,2);assert.equal(coverage.aggregate.groups.eligiblePairs,1);assert.equal(coverage.aggregate.byCohort.A.authoredDistant,2);assert(!coverage.aggregate.gate);
console.log(JSON.stringify({trivialFixturesPassed:true,noModelLoaded:true,noActualPilotDataRead:true}))
