import fs from'node:fs';import{familyAssignments,memberOrder}from'./assign.mjs';
for(let n=30;n<=40;n++){
 const keys=Array.from({length:n},(_,i)=>'family-'+i),m=familyAssignments(keys),counts=Array.from({length:4},()=>Array(4).fill(0));
 for(const family of keys){const a=m.get(family);if(a.length!==4||new Set(a).size!==4)throw Error('family reviewer crossover');for(let cell=0;cell<4;cell++)counts[a[cell]][cell]++;}
 for(const c of counts){if(Math.max(...c)-Math.min(...c)>1)throw Error('cell imbalance');if(c.reduce((a,b)=>a+b,0)!==n)throw Error('reviewer coverage');}
 for(let cell=0;cell<4;cell++){const v=counts.map(c=>c[cell]);if(Math.max(...v)-Math.min(...v)>1)throw Error('cell reviewer balance')}
 const reversed=familyAssignments(keys.slice().reverse());for(const k of keys)if(JSON.stringify(m.get(k))!==JSON.stringify(reversed.get(k)))throw Error('input order dependence');
}
const q=[{id:'u'},{id:'v'}];if(JSON.stringify(memberOrder(q))!==JSON.stringify(memberOrder(q.slice().reverse())))throw Error('member order dependence');
fs.writeFileSync('assignment-fixture-aggregate.json',JSON.stringify({familyCountsTested:[30,31,32,33,34,35,36,37,38,39,40],oneReviewerPerCell:true,oneCellPerFamilyReviewer:true,balancedCells:true,orderInvariant:true,scope:'fixture only, no actual data'},null,2)+'\n');
