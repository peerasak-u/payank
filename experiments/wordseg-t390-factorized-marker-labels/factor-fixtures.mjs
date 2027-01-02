import assert from'node:assert/strict';import{factorTarget}from './factor-consensus.mjs';
const t='ก.ข. อยู่',s=0,e=4,meta={targetStart:s,targetEnd:e,targetWhole:false},ref=(tokens,u=[])=>({shortTokens:tokens,confidence:u.length?'uncertain':'high',uncertaintyPositions:u,...meta});
const sep=['ก','.','ข','.',' ','อยู่'],att=['ก.','ข.',' ','อยู่'],mix=['ก.','ข','.',' ','อยู่'],whole=['ก.ข.',' ','อยู่'];
let r=factorTarget(t,ref(sep),ref(sep));assert(r.interAll);assert.deepEqual(r.attachment.map(x=>x.label),[0,0]);
r=factorTarget(t,ref(att),ref(att));assert(r.interAll);assert.deepEqual(r.attachment.map(x=>x.label),[1,1]);
r=factorTarget(t,ref(att,[1]),ref(sep));assert(r.interAll);assert.deepEqual(r.attachment.map(x=>x.label),[null,null]);
r=factorTarget(t,ref(mix),ref(mix));assert.deepEqual(r.attachment.map(x=>x.label),[1,0]);
r=factorTarget(t,ref(att,[2]),ref(att));assert(!r.interAll);assert.equal(r.inter[0].label,null);
r=factorTarget(t,{...ref(whole),targetWhole:true},ref(whole));assert(r.wholeExact&&r.interAll);assert.equal(r.attachment.length,0);
r=factorTarget(t,ref(att),ref(att),true);assert(!r.eligible&&r.reason==='overlap');
r=factorTarget(t,ref(whole),ref(att));assert(!r.interAll);
assert.throws(()=>factorTarget(t,ref(['ก.ข. อยู่']),ref(att)),/roundtrip/);
console.log(JSON.stringify({syntheticTrivialFixtures:9,passed:true,realT392Read:false,noFit:true}))
