// Run ONLY after root sealed raw overlap, independent full-text review and eligibility freeze.
// Input private accepted manifest [{id,text,pairFamily,groupFamily,author,targetStart,targetEnd,targetWhole}]
// One vote per arm/member, four reviewer crossover; each reviewer one cell per family.
import fs from'node:fs';import crypto from'node:crypto';import{render,displayA,displayB}from'./render.mjs';import{familyAssignments,memberOrder}from'./assign.mjs';
const name=process.argv[2];if(!name)throw Error('root-frozen accepted manifest path required');
const rows=fs.readFileSync(name,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),pairs=new Map,seen=new Set,authors={};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const r of rows){if(!r.author||!r.pairFamily||!r.groupFamily||typeof r.targetWhole!=='boolean'||seen.has(r.text))throw Error('manifest schema/duplicate');seen.add(r.text);const key=r.author+'::'+r.pairFamily,q=pairs.get(key)??[];q.push(r);pairs.set(key,q)}
for(const q of pairs.values()){
 if(q.length!==2||q[0].groupFamily!==q[1].groupFamily||q[0].targetWhole===q[1].targetWhole||q[0].text.slice(q[0].targetStart,q[0].targetEnd)!==q[1].text.slice(q[1].targetStart,q[1].targetEnd))throw Error('complete same-code pair required');
 authors[q[0].author]=(authors[q[0].author]??0)+1;
}
if(pairs.size<30||Object.keys(authors).length!==2||Object.values(authors).some(n=>n<10))throw Error('support fails: stop no rendering');
const assignments=familyAssignments(pairs.keys());
const {pretoken}=await import('../T397-role-consensus-audit/pretoken-provider.mjs');
const map=[],packs=[[],[],[],[]],collisions=[],roles=Array.from({length:4},()=>Array(4).fill(0)),supportedRoles=Array.from({length:4},()=>Array(4).fill(0));
for(const[key,q]of pairs){
 const order=memberOrder(q),rr=order.map(r=>render(r.text,r.targetStart,r.targetEnd,pretoken(r.text)));
 const supported=rr.every(x=>x.supported),perFamily=assignments.get(key);
 for(let j=0;j<2;j++){
  const r=order[j],v=rr[j];
  if(supported)collisions.push({id:r.id,pair:key,group:r.groupFamily,author:r.author,whole:r.targetWhole,A:JSON.stringify(v.A),B:JSON.stringify(v.B),vector:v.actual1024Bits});
  for(const arm of['A','B']){
   const cell=(arm==='A'?0:2)+j,reviewer=perFamily[cell],anon=sha('T401v2-opaque:'+arm+':'+reviewer+':'+r.id).slice(0,24);
   roles[reviewer][cell]++;
   map.push({anon,arm,reviewer,rawId:r.id,pair:key,group:r.groupFamily,author:r.author,whole:r.targetWhole,supported});
   if(supported){supportedRoles[reviewer][cell]++;packs[reviewer].push({id:anon,context:arm==='A'?displayA(v.A):displayB(v.B)})}
  }
 }
}
for(let j=0;j<4;j++){
 const p=packs[j];p.sort((x,y)=>sha('T401v2-shuffle:'+j+':'+x.id).localeCompare(sha('T401v2-shuffle:'+j+':'+y.id)));
 fs.writeFileSync('blind-r'+j+'.jsonl',p.map(v=>JSON.stringify(v)).join('\n')+'\n');
}
fs.writeFileSync('assignment-private.jsonl',map.map(v=>JSON.stringify(v)).join('\n')+'\n');
fs.writeFileSync('collision-records-private.jsonl',collisions.map(v=>JSON.stringify(v)).join('\n')+'\n');
fs.writeFileSync('prepare-aggregate.json',JSON.stringify({version:2,acceptedPairs:pairs.size,authors,alignedPairs:collisions.length/2,reviewPacks:packs.map(p=>p.length),roles,supportedRoles,roleOrder:['A_member0','A_member1','B_member0','B_member1'],fixedStage:'T342 rounded-new fold0 pretoken-only'},null,2)+'\n');
