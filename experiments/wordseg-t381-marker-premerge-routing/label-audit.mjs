import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const out={},eligible=[];
function exactTokens(r,a,b){let at=0,inside=[];for(const t of r.shortTokens){const end=at+t.length;if(at>=a&&end<=b)inside.push(t);at=end}return inside}
for(const [pool,src]of [['T370','../T370-marker-training-consensus/'],['T374','../T374-marker-training-consensus/']]){
 const R=read(src+'accepted-private.jsonl'),A=new Map(read(src+'combined-author-private.jsonl').map(r=>[r.id,r])),B=new Map([0,1,2,3].flatMap(k=>read(src+'review-b'+k+'-private.jsonl')).map(r=>[r.id,r]));
 const stat={pairs:R.length/2,positive:0,negative:0,negativeBothExact:0,negativeAuthorExact:0,negativeReviewerExact:0,negativeBothSameOther:0,negativeAgreementMismatch:0,individualMarkerShapeUnits:0,bothExactIndividualShapeUnits:0,authorExactIndividualShapeUnits:0,reviewerExactIndividualShapeUnits:0,positiveBothExact:0};
 const groups=new Map();
 for(const r of R){
  const a=A.get(r.id),b=B.get(r.id),s=r.targetStart,e=r.targetEnd,t=r.text.slice(s,e);if(!a||!b||a.shortTokens.join('')!==r.text||b.shortTokens.join('')!==r.text)throw Error('raw/reference mismatch');
  if([...a.uncertaintyPositions,...b.uncertaintyPositions].some(x=>x>=s&&x<=e))throw Error('target uncertainty');
  const ax=exactTokens(a,s,e),bx=exactTokens(b,s,e);if(ax.join('')!==t||bx.join('')!==t)throw Error('target endpoint parity');
  const expected=r.targetWhole?[t]:t.match(/[ก-ฮ]{1,2}\./gu);if(expected.join('')!==t)throw Error('target shape');
  const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),ag=eq(ax,expected)&&eq(bx,expected);
  const rec=groups.get(r.pairFamily)??[];rec.push({...r,pool,agreedExact:ag});groups.set(r.pairFamily,rec);
  if(r.targetWhole){stat.positive++;stat.positiveBothExact+=ag}
  else{stat.negative++;stat.negativeBothExact+=ag;stat.negativeAuthorExact+=eq(ax,expected);stat.negativeReviewerExact+=eq(bx,expected);stat.negativeBothSameOther+=eq(ax,bx)&&!ag;stat.negativeAgreementMismatch+=!eq(ax,bx);
   let at=0;const spans=x=>{let n=0;return new Set(x.map(t=>{let a=n;n+=t.length;return a+':'+n}))},ma=spans(ax),mb=spans(bx);
   for(const marker of expected){let key=at+':'+(at+marker.length);stat.individualMarkerShapeUnits++;stat.authorExactIndividualShapeUnits+=ma.has(key);stat.reviewerExactIndividualShapeUnits+=mb.has(key);stat.bothExactIndividualShapeUnits+=ma.has(key)&&mb.has(key);at+=marker.length}
  }
 }
 for(const rs of groups.values()){if(rs.length!==2||rs[0].targetWhole===rs[1].targetWhole)throw Error('family');if(rs.every(r=>r.agreedExact))eligible.push(...rs.map(({agreedExact,...r})=>r))}
 out[pool]=stat;
}
const total=Object.fromEntries(Object.keys(out.T370).map(k=>[k,out.T370[k]+out.T374[k]]));
const acceptedPairs=eligible.length/2,gate=acceptedPairs>=40&&total.negativeBothExact>=30;
fs.writeFileSync('eligible-exact-private.jsonl',eligible.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('label-audit-aggregate.json',JSON.stringify({pool:out,total,acceptedPairs,gate},null,2)+'\n');console.log({pool:out,total,acceptedPairs,gate})
