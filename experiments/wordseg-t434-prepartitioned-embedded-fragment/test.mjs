import assert from 'node:assert/strict';import{alphabet,classes,initialPartition}from './partition.mjs';
const all=[...alphabet];assert.equal(new Set(all).size,all.length);assert.equal(classes.A.length+classes.B.length,all.length);assert([...classes.A].every(x=>!classes.B.includes(x)));let cases=0;
for(const [i,c] of all.entries())for(const lead of ['',...'เแโใไ']){assert.equal(initialPartition(lead+c+'ก'),i%2?'B':'A');cases++}
for(const x of ['', 'เ', 'เแ', 'ไทย Latin', '〃', '42']){assert.equal(initialPartition(x),null);cases++}
console.log(JSON.stringify({syntheticOnly:true,alphabetSigns:all.length,partitionSizes:[classes.A.length,classes.B.length],checks:cases,allPassed:true}));
