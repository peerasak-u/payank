import fs from'node:fs';
const P='../T453-original-register-authoring/',J=p=>JSON.parse(fs.readFileSync(P+p)),rd=p=>fs.readFileSync(P+p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),m=J('manifest-private.json'),raw=new Map(J('annotation-raw-private.json').map(r=>[r.id,r.text])),link=new Map(J('annotation-link-private.json').map(r=>[r.id,r])),all=new Map;
for(const r of ['rA','rB','rC','rD'].flatMap(k=>rd('review-'+k+'-private.jsonl'))){const a=all.get(r.id)||new Map;if(a.has(r.reviewerId))throw Error('duplicate');a.set(r.reviewerId,r);all.set(r.id,a)}
function cuts(t){let n=0,s=new Set;for(const x of t){n+=x.length;s.add(n)}s.delete(n);return s}
const agg=()=>({rows:0,bothHigh:0,exactBothHigh:0,exactShortHigh:0,exactLongHigh:0,shortOnlyHigh:0,longOnlyHigh:0,neitherHigh:0,uncertainAny:0,gaps:0,shortAgree:0,longAgree:0,jointAgree:0,shortDiff:0,longDiff:0,shortDiff0:0,shortDiffLE1:0,shortDiffLE2:0,shortDiffLE5:0,jointDiffLE1:0,jointDiffLE2:0,jointDiffLE5:0,exactShortAll:0,exactLongAll:0,roots:new Set});
const total=agg(),reg={},length={},root=new Map;
function dif(a,b){let n=0;for(const v of a)if(!b.has(v))n++;for(const v of b)if(!a.has(v))n++;return n}
for(const row of m.rows){
 const r=link.get(row.id),t=raw.get(row.id),a=all.get(row.id).get(row.reviewerIds[0]),b=all.get(row.id).get(row.reviewerIds[1]);if(a.shortTokens.join('')!==t||b.shortTokens.join('')!==t||a.longTokens.join('')!==t||b.longTokens.join('')!==t)throw Error('reconstruction');
 const x=cuts(a.shortTokens),y=cuts(b.shortTokens),l=cuts(a.longTokens),n=cuts(b.longTokens),sd=dif(x,y),ld=dif(l,n);
 const high=a.confidence==='high'&&b.confidence==='high',jointDiff=new Set([...x,...y,...l,...n].filter(p=>x.has(p)!==y.has(p)||l.has(p)!==n.has(p))).size, bin=t.length<90?'40-89':t.length<120?'90-119':'120-180';
 const rr=root.get(r.root)||agg();root.set(r.root,rr);
 for(const z of [total,reg[r.register]??=agg(),length[bin]??=agg(),rr]){
  z.rows++;z.roots.add(r.root);z.bothHigh+=+high;z.uncertainAny+=+!high;z.exactShortAll+=+(sd===0);z.exactLongAll+=+(ld===0);
  z.exactBothHigh+=+(high&&sd===0&&ld===0);z.exactShortHigh+=+(high&&sd===0);z.exactLongHigh+=+(high&&ld===0);z.shortOnlyHigh+=+(high&&sd===0&&ld>0);z.longOnlyHigh+=+(high&&ld===0&&sd>0);z.neitherHigh+=+(high&&sd>0&&ld>0);
  z.shortDiff+=sd;z.longDiff+=ld;z.shortDiff0+=+(sd===0);z.shortDiffLE1+=+(sd<=1);z.shortDiffLE2+=+(sd<=2);z.shortDiffLE5+=+(sd<=5);z.jointDiffLE1+=+(jointDiff<=1);z.jointDiffLE2+=+(jointDiff<=2);z.jointDiffLE5+=+(jointDiff<=5);
  for(const p of row.learnablePositions){const sa=x.has(p)===y.has(p),la=l.has(p)===n.has(p);z.gaps++;z.shortAgree+=+sa;z.longAgree+=+la;z.jointAgree+=+(sa&&la);}
 }
}
const old=J('annotation-aggregate.json');if(total.exactBothHigh!==old.strictRows||total.rows!==286||total.gaps!==20699)throw Error('strict/native parity');
const conv=z=>({...z,roots:z.roots.size,shortGapAgreement:z.shortAgree/z.gaps,longGapAgreement:z.longAgree/z.gaps,jointGapAgreement:z.jointAgree/z.gaps});
const rootBal={short:[...root.values()].reduce((n,z)=>n+z.shortAgree/z.gaps,0)/root.size,long:[...root.values()].reduce((n,z)=>n+z.longAgree/z.gaps,0)/root.size,joint:[...root.values()].reduce((n,z)=>n+z.jointAgree/z.gaps,0)/root.size};
const out={scope:'post-frozen label disagreement audit; semantic correctness unknown; no training or relabeling',total:conv(total),byRegister:Object.fromEntries(Object.entries(reg).map(([k,v])=>[k,conv(v)])),byLength:Object.fromEntries(Object.entries(length).map(([k,v])=>[k,conv(v)])),rootBalanced:rootBal};
fs.writeFileSync('audit-aggregate.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(out.total,rootBal);
