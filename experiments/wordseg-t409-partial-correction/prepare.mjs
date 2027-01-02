import {fs,sha,read,identity,trustedGeometry,cuts,validateReview,certify} from './shared.mjs';
const T='../T406-independent-requalification/',P='../rebuild/',D='../T408-dual-label-diagnostic/';
const write=(p,a)=>fs.writeFileSync(p,a.map(x=>JSON.stringify(x)).join('\n')+'\n',{flag:'wx'});
const digest=p=>sha(fs.readFileSync(p));
const prereg='8828b12526556ae2ae6817b86eef097a9eaaf456d305bb26f69e28b19ef53f1e';
if(digest('PREREG.md')!==prereg||digest(D+'result-aggregate.json')!=='ac14b35bbe8406414cef1002e582a519b126428f23ead226b508ba710c0da671')throw Error('prereg/audit drift');
const inputFiles=[T+'raw-private.jsonl',T+'map-private.jsonl',T+'certification-outcomes-private.jsonl',T+'certification-aggregate.json',P+'v13-private.jsonl',P+'group-roots-private.json',P+'row-folds-private.json',D+'result-aggregate.json','PREREG.md','IMPLEMENTATION.md','shared.mjs','prepare.mjs','score.mjs','REVIEWER-RUBRIC.md'];
for(let n=0;n<4;n++)inputFiles.push(T+'raw-b'+n+'.jsonl',T+'review-b'+n+'-a-private.jsonl',T+'review-b'+n+'-b-private.jsonl');
const raw=read(T+'raw-private.jsonl'), map=new Map(read(T+'map-private.jsonl').map(x=>[x.id,x])), old=new Map(read(T+'certification-outcomes-private.jsonl').map(x=>[x.id,x])), rows=read(P+'v13-private.jsonl'),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),folds=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
const rs=new Map(raw.map(x=>[x.id,x])),seen=new Set,changed=[],agreed=[],link=[],state=(S,L,p)=>String(+S.has(p))+String(+L.has(p)),rawbin=n=>n<40?'1-39':n<80?'40-79':n<160?'80-159':'160+',spanbin=n=>n<=2?'1-2':n<=4?'3-4':n<=6?'5-6':n<=12?'7-12':'13+';
function spanlens(tokens){let p=0,m=new Map;for(let j=0;j<tokens.length;j++){const n=tokens[j].length;for(let q=p+1;q<p+n;q++)m.set(q,n);p+=n;if(j+1<tokens.length)m.set(p,Math.max(n,tokens[j+1].length))}return m;}
let joint=0,qualified=0,divergent=0,uncertain=0;
for(let n=0;n<4;n++){
 const A=new Map(read(T+'review-b'+n+'-a-private.jsonl').map(x=>[x.id,x])),B=new Map(read(T+'review-b'+n+'-b-private.jsonl').map(x=>[x.id,x])),br=read(T+'raw-b'+n+'.jsonl');if(A.size!==80||B.size!==80||br.length!==80)throw Error('batch');
 for(const x of br){
  if(seen.has(x.id)||rs.get(x.id)?.text!==x.text)throw Error('link');seen.add(x.id);const m=map.get(x.id),r=rows[m.rowIndexV13],o=old.get(x.id),root=roots[m.rowIndexV13],fold=folds[m.rowIndexV13];
  if(r.partition!=='train'||r.id!==m.originalId||r.text!==x.text||identity(r)!==m.exactAnnotationIdentitySHA256||o.rowIndexV13!==m.rowIndexV13||!Number.isInteger(root)||fold!==folds[root])throw Error('identity/fold');
  const g=trustedGeometry(r),a=validateReview(x,A.get(x.id),g),b=validateReview(x,B.get(x.id),g),c=certify(r,x,A.get(x.id),B.get(x.id),g);if(!a.ok||!b.ok)throw Error('A/B validation');for(const k of Object.keys(c))if(c[k]!==o[k])throw Error('outcome');if(g.joint.size!==o.originalJoint)throw Error('joint');joint+=g.joint.size;qualified+=+o.qualified;
  const S=cuts(r.tokens,r.text,g.legal),L=cuts(r.longTokens,r.text,g.legal),sl=spanlens(r.tokens),ll=spanlens(r.longTokens);
  for(const p of g.joint){if(a.us.has(p)||b.us.has(p)||a.ul.has(p)||b.ul.has(p)){uncertain++;continue}const aa=state(a.S,a.L,p),bb=state(b.S,b.L,p),orig=state(S,L,p);if(aa!==bb){divergent++;continue}
   if(!sl.has(p)||!ll.has(p))throw Error('span');
   const q={oldId:x.id,offset:p,root,fold,rawBin:rawbin(r.text.length),sBin:spanbin(sl.get(p)),lBin:spanbin(ll.get(p)),original:orig,consensus:aa};
   (aa===orig?agreed:changed).push(q);
  }
  link.push({oldId:x.id,id:sha('T409-raw-blind-v1|id|'+x.id).slice(0,24),batch:n,rowIndexV13:m.rowIndexV13});
 }
}
if(seen.size!==320||joint!==15755||qualified!==27||changed.length!==531||agreed.length!==14708||divergent!==417||uncertain!==99||new Set(link.map(x=>x.id)).size!==320)throw Error('frozen counts');
const counts={},trans={};for(const q of agreed)counts[q.original]=(counts[q.original]||0)+1;for(const q of changed){const k=q.original+'->'+q.consensus;trans[k]=(trans[k]||0)+1;}
if(JSON.stringify(Object.fromEntries(Object.entries(trans).sort()))!==JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(D+'result-aggregate.json')).tasks.joint.consensusKnownTransitionCounts).filter(([k])=>k.slice(0,2)!==k.slice(-2)).sort())))throw Error('transition parity');
const key=q=>q.oldId+'|'+q.offset;
changed.sort((a,b)=>counts[a.original]-counts[b.original]||sha('T409-panel-v1|'+key(a)).localeCompare(sha('T409-panel-v1|'+key(b))));
const taken=new Set,matched=[];const same=[0,0,0,0];const fields=['root','rawBin','sBin','lBin'];
for(const t of changed){
 let best=null,bestRank=Infinity,bestHash='';
 for(const q of agreed){if(q.original!==t.original||taken.has(key(q)))continue;const rank=fields.reduce((n,f)=>n*2+ +(t[f]!==q[f]),0);if(rank>bestRank)continue;const h=sha('T409-panel-control-v1|'+key(t)+'|'+key(q));if(rank<bestRank||h<bestHash){best=q;bestRank=rank;bestHash=h}}
 if(!best)throw Error('no exact-state control');taken.add(key(best));matched.push({target:t,control:best});fields.forEach((f,i)=>same[i]+=+(t[f]===best[f]));
}
if(matched.length!==531||taken.size!==531)throw Error('panel');
const rest=agreed.filter(q=>!taken.has(key(q)));if(rest.length!==14177)throw Error('descriptive');
write('matched-panel-private.jsonl',matched);write('remaining-agreed-private.jsonl',rest);write('link-private.jsonl',link);
for(let n=0;n<4;n++){
 const items=link.filter(x=>x.batch===n).sort((a,b)=>sha('T409-raw-blind-v1|'+a.oldId).localeCompare(sha('T409-raw-blind-v1|'+b.oldId))).map(x=>({id:x.id,text:rs.get(x.oldId).text}));write('raw-b'+n+'.jsonl',items);
}
const outputFiles=['matched-panel-private.jsonl','remaining-agreed-private.jsonl','link-private.jsonl',...Array.from({length:4},(_,n)=>'raw-b'+n+'.jsonl')];
const freeze=Object.fromEntries([...inputFiles,...outputFiles].map(p=>[p,digest(p)]));fs.writeFileSync('freeze-private.json',JSON.stringify(freeze,null,2)+'\n',{flag:'wx'});
const aggregate={rows:320,batches:[80,80,80,80],originalQualified:27,originalJoint:joint,targets:531,controls:531,remainingAgreed:14177,reviewDisagree:417,uncertain:99,exactStateMatches:531,secondaryExactMatches:Object.fromEntries(fields.map((f,i)=>[f,same[i]])),secondaryExactMatchPct:Object.fromEntries(fields.map((f,i)=>[f,same[i]/531*100])),targetTransitions:trans,originalAgreedStateCounts:counts,targetRoots:new Set(changed.map(q=>q.root)).size,controlRoots:new Set(matched.map(q=>q.control.root)).size,newOpaqueIds:true,privateFreeze:true};
fs.writeFileSync('inventory-aggregate.json',JSON.stringify(aggregate,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(aggregate,null,2));
