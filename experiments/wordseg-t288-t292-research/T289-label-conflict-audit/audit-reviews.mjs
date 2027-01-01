import fs from 'node:fs';import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),rows=read('../rebuild/v13-private.jsonl'),map=read('id-map-private.jsonl'),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function cuts(text,tokens){if(!Array.isArray(tokens)||tokens.some(t=>typeof t!=='string'||!t.length)||tokens.join('')!==text)throw Error('roundtrip');const egc=new Set([...seg.segment(text)].map(q=>q.index));egc.add(text.length);let at=0,out=new Set([0]);for(const t of tokens){at+=t.length;if(!egc.has(at)||at!==text.length&&!legal(text,at))throw Error('illegal');out.add(at)}return out}
const inside=(set,a,b)=>[...set].filter(x=>x>a&&x<b),eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const validated=[],result=[];
for(let k=0;k<3;k++){
 let items=read('raw-fold'+k+'.jsonl'),a=new Map(read('review-f'+k+'a-private.jsonl').map(x=>[x.id,x])),b=new Map(read('review-f'+k+'b-private.jsonl').map(x=>[x.id,x])),idmap=new Map(map.filter(r=>r.originalFold===k).map(r=>[r.blindID,r]));
 if([items.length,a.size,b.size,idmap.size].some(n=>n!==32))throw Error('pack identity');
 let q={fold:k,rows:items.length,valid:0,strict:0,strictChanged:0,strictSChanged:0,strictLChanged:0,focusAgreementAuditOnly:0,focusAgreementChangedAuditOnly:0,focusAgreementJoinAuditOnly:0,focusAgreementSplitAuditOnly:0,fullHigh:0,exactS:0,exactL:0,invalid:0};
 for(const r of items){const m=idmap.get(r.id),x=a.get(r.id),y=b.get(r.id),orig=rows[m?.row];if(!m||!x||!y||!orig||orig.text!==r.text)throw Error('id');let s1,s2,l1,l2;
  try{s1=cuts(r.text,x.shortTokens);s2=cuts(r.text,y.shortTokens);l1=cuts(r.text,x.longTokens);l2=cuts(r.text,y.longTokens);for(const [s,l]of [[s1,l1],[s2,l2]])for(const z of l)if(!s.has(z))throw Error('nest')}
  catch(e){q.invalid++;continue}q.valid++;
  const start=m.focusStart,end=m.focusEnd;if(r.text.slice(start,end)!==m.surface)throw Error('map');
  const high=x.confidence==='high'&&y.confidence==='high',es=eq(x.shortTokens,y.shortTokens),el=eq(x.longTokens,y.longTokens);q.fullHigh+=+high;q.exactS+=+es;q.exactL+=+el;
  const uncertain=[...(x.uncertaintyPositions||[]),...(y.uncertaintyPositions||[])];const focus=[s1,s2,l1,l2].every(s=>s.has(start)&&s.has(end))&&eq(inside(s1,start,end),inside(s2,start,end))&&eq(inside(l1,start,end),inside(l2,start,end))&&!uncertain.some(z=>z>=start&&z<=end);
  if(!focus)continue;
  const oldS=cuts(orig.text,orig.tokens),oldL=cuts(orig.text,orig.longTokens),newS=inside(s1,start,end),newL=inside(l1,start,end),diffS=!eq(inside(oldS,start,end),newS),diffL=!eq(inside(oldL,start,end),newL);
  // This local diagnostic is explicitly not a replacement/relaxation of the predeclared strict gate.
  q.focusAgreementAuditOnly++;q.focusAgreementChangedAuditOnly+=+(diffS||diffL);q.focusAgreementJoinAuditOnly+=+(newS.length===0);q.focusAgreementSplitAuditOnly+=+(newS.length>0);
  if(!(high&&es&&el&&!uncertain.length))continue;
  q.strict++;q.strictChanged+=+(diffS||diffL);q.strictSChanged+=+diffS;q.strictLChanged+=+diffL;
  if(diffS||diffL)validated.push({fold:k,row:m.row,focusStart:start,focusEnd:end,shortCuts:newS,longCuts:newL});
 }
 result.push(q)
}
fs.writeFileSync('review-aggregate.json',JSON.stringify({scope:'Predeclared strict reviewer agreement gate; focus-only agreement reported solely as exploratory audit, not training authorization. No held/official data.',folds:result,strictChanged:validated.length},null,2)+'\n');fs.writeFileSync('strict-changes-private.jsonl',validated.map(x=>JSON.stringify(x)).join('\n')+'\n');console.log(result)
