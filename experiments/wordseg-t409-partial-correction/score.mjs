import {fs,sha,read,identity,trustedGeometry,cuts,validateReview,certify} from './shared.mjs';
if(!process.argv.includes('--score-frozen')&&!process.argv.includes('--materialize-after-root-approval'))throw Error('explicit mode required');
const T='../T406-independent-requalification/',P='../rebuild/';
const digest=p=>sha(fs.readFileSync(p)), freeze=JSON.parse(fs.readFileSync('freeze-private.json'));for(const [p,h]of Object.entries(freeze))if(digest(p)!==h)throw Error('freeze changed '+p);
const cfiles=Array.from({length:4},(_,n)=>'review-b'+n+'-c-private.jsonl'),cDig=Object.fromEntries(cfiles.map(p=>[p,digest(p)]));const cfreeze='C-review-freeze-private.json';
if(fs.existsSync(cfreeze)){if(JSON.stringify(JSON.parse(fs.readFileSync(cfreeze)))!==JSON.stringify(cDig))throw Error('C changed after frozen linkage')}else fs.writeFileSync(cfreeze,JSON.stringify(cDig,null,2)+'\n',{flag:'wx'});
const link=read('link-private.jsonl'),panel=read('matched-panel-private.jsonl'),rest=read('remaining-agreed-private.jsonl'),map=new Map(read(T+'map-private.jsonl').map(x=>[x.id,x])),old=new Map(read(T+'certification-outcomes-private.jsonl').map(x=>[x.id,x])),rows=read(P+'v13-private.jsonl'),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),folds=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
const lookup=new Map,allRoots=new Set,invalid={},state=(S,L,p)=>String(+S.has(p))+String(+L.has(p));let qualified=0,joint=0;
const anyU=(v,p)=>v.us.has(p)||v.ul.has(p);
for(let n=0;n<4;n++){
 const A=new Map(read(T+'review-b'+n+'-a-private.jsonl').map(x=>[x.id,x])),B=new Map(read(T+'review-b'+n+'-b-private.jsonl').map(x=>[x.id,x])),CR=read(cfiles[n]),C=new Map(CR.map(x=>[x.id,x])),raw=read('raw-b'+n+'.jsonl'),rr=new Map(raw.map(x=>[x.id,x]));
 if(A.size!==80||B.size!==80||CR.length!==80||C.size!==80||rr.size!==80||[...C.keys()].some(id=>!rr.has(id)))throw Error('C inventory invalid');
 for(const q of link.filter(x=>x.batch===n)){
  const x=rr.get(q.id),m=map.get(q.oldId),r=rows[m.rowIndexV13],o=old.get(q.oldId),root=roots[m.rowIndexV13],fold=folds[m.rowIndexV13];
  if(q.rowIndexV13!==m.rowIndexV13||r.partition!=='train'||r.id!==m.originalId||r.text!==x.text||identity(r)!==m.exactAnnotationIdentitySHA256||o.rowIndexV13!==m.rowIndexV13||fold!==folds[root]||lookup.has(q.oldId))throw Error('identity/link');
  const g=trustedGeometry(r),oa={id:q.oldId,text:x.text},a=validateReview(oa,A.get(q.oldId),g),b=validateReview(oa,B.get(q.oldId),g),c=validateReview(x,C.get(q.id),g),cert=certify(r,oa,A.get(q.oldId),B.get(q.oldId),g);
  if(!a.ok||!b.ok)throw Error('A/B drift');for(const k of Object.keys(cert))if(cert[k]!==o[k])throw Error('outcome parity');if(g.joint.size!==o.originalJoint)throw Error('joint');
  if(!c.ok)invalid[c.reason]=(invalid[c.reason]||0)+1;
  qualified+=+o.qualified;joint+=g.joint.size;allRoots.add(root);lookup.set(q.oldId,{q,r,g,a,b,c,o,root,fold,S:cuts(r.tokens,r.text,g.legal),L:cuts(r.longTokens,r.text,g.legal)});
 }
}
if(lookup.size!==320||qualified!==27||joint!==15755||panel.length!==531||rest.length!==14177)throw Error('support');
function check(q,expectChanged){const v=lookup.get(q.oldId),p=q.offset;if(!v||!v.g.joint.has(p)||v.root!==q.root||v.fold!==q.fold||state(v.S,v.L,p)!==q.original||state(v.a.S,v.a.L,p)!==q.consensus||state(v.b.S,v.b.L,p)!==q.consensus||anyU(v.a,p)||anyU(v.b,p)||(q.original!==q.consensus)!==expectChanged)throw Error('panel parity');}
function score(q,changed){check(q,changed);const v=lookup.get(q.oldId),p=q.offset;if(!v.c.ok)return {...q,result:'invalid',pass:0};if(anyU(v.c,p))return {...q,result:'uncertain',pass:0};const cs=state(v.c.S,v.c.L,p),result=cs===q.consensus?'confirmed':cs===q.original?'original':'third';return {...q,result,pass:+(result==='confirmed')};}
const key=q=>q.oldId+'|'+q.offset,seen=new Set;for(const {target,control}of panel){if(target.original!==control.original)throw Error('not exact matched');for(const q of [target,control]){if(seen.has(key(q)))throw Error('duplicate');seen.add(key(q));}}for(const q of rest){if(seen.has(key(q)))throw Error('rest overlap');seen.add(key(q));}
const targets=panel.map(x=>score(x.target,true)),controls=panel.map(x=>score(x.control,false)),remaining=rest.map(x=>score(x,false)),agreed=[...controls,...remaining];
function summary(x){const rs=new Map,counts={confirmed:0,original:0,third:0,uncertain:0,invalid:0};let passes=0;for(const q of x){counts[q.result]++;passes+=q.pass;const v=rs.get(q.root)||[0,0];v[0]+=q.pass;v[1]++;rs.set(q.root,v)}return {n:x.length,roots:rs.size,counts,confirmationPct:100*passes/x.length,rootBalancedPct:100*[...rs.values()].reduce((n,[p,k])=>n+p/k,0)/rs.size}}
function strat(x,f){const m={};for(const q of x)(m[f(q)]??=[]).push(q);return Object.fromEntries(Object.entries(m).sort().map(([k,v])=>[k,summary(v)]))}
const panels={targets,controls,remaining,agreed},R=[...allRoots].sort((a,b)=>a-b),ri=new Map(R.map((r,i)=>[r,i])),byroot={};
for(const [name,x]of Object.entries(panels)){const p=new Float64Array(R.length),n=new Float64Array(R.length);for(const q of x){p[ri.get(q.root)]+=q.pass;n[ri.get(q.root)]++}byroot[name]={p,n};}
let rng=40901;function next(){rng=(rng+0x6D2B79F5)|0;let t=rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}
const boots=Object.fromEntries(Object.keys(panels).map(k=>[k,{raw:[],balanced:[]}])) ,diff=[];
for(let b=0;b<10000;b++){
 const draws=new Int32Array(R.length);for(let i=0;i<R.length;i++)draws[Math.floor(next()*R.length)]++;
 for(const [k,{p,n}]of Object.entries(byroot)){let pass=0,den=0,bal=0,br=0;for(let i=0;i<R.length;i++)if(draws[i]&&n[i]){const c=draws[i];pass+=c*p[i];den+=c*n[i];bal+=c*p[i]/n[i];br+=c;}if(!den||!br)throw Error('empty bootstrap');boots[k].raw.push(100*pass/den);boots[k].balanced.push(100*bal/br);}
 diff.push(boots.targets.balanced[b]-boots.controls.balanced[b]);
}
const ci=a=>{a.sort((a,b)=>a-b);return [a[249],a[9749]]};const summaries=Object.fromEntries(Object.entries(panels).map(([k,x])=>[k,{...summary(x),rawRootBootstrapCI:ci(boots[k].raw),balancedRootBootstrapCI:ci(boots[k].balanced),byFold:strat(x,q=>q.fold),byRawUTF16Bin:strat(x,q=>q.rawBin),byOriginalSSpanBin:strat(x,q=>q.sBin),byOriginalLSpanBin:strat(x,q=>q.lBin)}]));
const trans=strat(targets,q=>q.original+'->'+q.consensus);
const candidate=[],reasonCounts={},uniqueMasked=new Set,changedRoots=new Set,foldChanged=[0,0,0],foldRoots=[new Set,new Set,new Set];let changed=0,unchanged=0,eligibleRows=0,nativeNum=0,legalNativeNum=0,bufferMasked=0,baseAmbiguous=0,ambiguousNonnative=0;
function inc(k){reasonCounts[k]=(reasonCounts[k]||0)+1;}
for(const v of lookup.values()){
 if(v.o.qualified)continue;eligibleRows++;
 const {r,g,a,b,c,S,L,q,root,fold}=v,native=[...g.native].sort((x,y)=>x-y),legal=native.filter(p=>g.legal.has(p));nativeNum+=native.length;legalNativeNum+=legal.length;
 const ambiguity=new Map,buffer=new Set;
 const add=(p,k)=>{if(!ambiguity.has(p))ambiguity.set(p,new Set);ambiguity.get(p).add(k);};
 for(const p of [...g.sm,...g.lm])if(g.legal.has(p)||g.native.has(p))add(p,'original_mask');
 for(const p of native)if(!g.joint.has(p))add(p,'outside_original_joint');
 if(!c.ok){for(const p of native)add(p,'invalid_or_unlocalized_C');}
 else for(const p of g.legal){
  if(anyU(a,p)||anyU(b,p)||anyU(c,p))add(p,'review_uncertainty');
  const aa=state(a.S,a.L,p),bb=state(b.S,b.L,p),cc=state(c.S,c.L,p);
  if(aa!==bb||aa!==cc)add(p,'review_disagreement');
 }
 for(const p of ambiguity.keys()){
  if(g.native.has(p))baseAmbiguous++;else ambiguousNonnative++;
  let prev=null,next=null;for(const x of legal){if(x<p)prev=x;else if(x>p){next=x;break}}
  if(prev!==null)buffer.add(prev);if(next!==null)buffer.add(next);
 }
 const labels=[],mask=[];
 for(const p of native){
  const reasons=new Set(ambiguity.get(p)||[]);if(buffer.has(p)){reasons.add('one_gap_buffer');bufferMasked++;}
  if(!g.joint.has(p))reasons.add('outside_original_joint');
  if(!c.ok)reasons.add('invalid_or_unlocalized_C');
  if(reasons.size){mask.push({offset:p,reasons:[...reasons].sort()});uniqueMasked.add(q.oldId+'|'+p);for(const k of reasons)inc(k);continue;}
  const aa=state(a.S,a.L,p),bb=state(b.S,b.L,p),cc=state(c.S,c.L,p),orig=state(S,L,p);
  if(!g.legal.has(p)||!g.joint.has(p)||aa!==bb||aa!==cc||anyU(a,p)||anyU(b,p)||anyU(c,p))throw Error('unsafe retention');
  labels.push({offset:p,S:+aa[0],L:+aa[1],originalS:+orig[0],originalL:+orig[1],provenance:aa===orig?'triple_original':'triple_changed'});
  if(aa===orig)unchanged++;else {changed++;changedRoots.add(root);foldChanged[fold]++;foldRoots[fold].add(root);}
 }
 if(labels.length+mask.length!==native.length)throw Error('mask coverage');
 candidate.push({rowIndexV13:q.rowIndexV13,oldId:q.oldId,root,fold,labels,mask});
}
if(eligibleRows!==293||nativeNum!==changed+unchanged+uniqueMasked.size)throw Error('mask totals');
const passes=(s,n,b,l)=>s.confirmationPct>=n&&s.rootBalancedPct>=b&&s.balancedRootBootstrapCI[0]>=l;
const gates={inventory:true,changed:passes(summaries.targets,70,70,60),granularity00to10:trans['00->10'].confirmationPct>=70,controls:passes(summaries.controls,90,90,85),remainingOriginal:passes(summaries.remaining,90,90,85),retainedChanged:changed>=250&&changedRoots.size>=100,foldSupport:foldChanged.every(x=>x>=40)&&foldRoots.every(s=>s.size>=20),retainedUnchanged:unchanged>=5000};
const gate=Object.values(gates).every(Boolean);const result={scope:'T409 frozen data-only C review; T406 unchanged; no fit',reviewCoverage:320,originalCertified:27,invalidC:invalid,summary:summaries,transitions:trans,pairedRootBalancedDifferenceCI:ci(diff),bootstrap:{seed:40901,reps:10000,roots:R.length},mask:{revisedRows:eligibleRows,nativeNum,legalNativeNum,baseAmbiguousNative:baseAmbiguous,ambiguousNonnative,bufferMarkedNative:bufferMasked,masked:uniqueMasked.size,reasonCounts,retainedChanged:changed,retainedUnchanged:unchanged,changedRoots:changedRoots.size,foldChanged,foldChangedRoots:foldRoots.map(x=>x.size)},gates,gatePass:gate,materialization:'Requires separate root approval and explicit second invocation; no original corpus edits'};
const s=JSON.stringify(result,null,2)+'\n';if(fs.existsSync('result-aggregate.json')){if(fs.readFileSync('result-aggregate.json','utf8')!==s)throw Error('score changed')}else fs.writeFileSync('result-aggregate.json',s,{flag:'wx'});
if(process.argv.includes('--materialize-after-root-approval')){if(!gate)throw Error('gate failed, no materialization');fs.writeFileSync('new-partial-training-private.jsonl',candidate.map(x=>JSON.stringify(x)).join('\n')+'\n',{flag:'wx'});}
console.log(JSON.stringify({summary:Object.fromEntries(Object.entries(summaries).map(([k,v])=>[k,{n:v.n,roots:v.roots,counts:v.counts,confirmationPct:v.confirmationPct,rootBalancedPct:v.rootBalancedPct,balancedRootBootstrapCI:v.balancedRootBootstrapCI}])),transitions:trans,mask:result.mask,gates,gatePass:gate},null,2));
