import fs from'node:fs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse);
const gate=J('annotation-aggregate.json');if(!gate.pass||fs.existsSync('counts-private.json'))throw Error('gate or already evaluated');
const rows=read('short-eval-private.jsonl');if(rows.length!==gate.admitted||rows.some(r=>r.role!=='EVAL'))throw Error('scope');
const seeds=[6101,7103],arms=['F0','M'],authors=['A','B','C','D'];
function model(dir,tag){const b=fs.readFileSync(dir+'/'+tag+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J(dir+'/packages/'+tag+'/result.json');return createModel(cfg,w)}
function spans(ts){let n=0,a=[];for(const t of ts){if(t.trim())a.push([n+':'+(n+t.length),t]);n+=t.length}return a}
function cuts(ts){let n=0,c=new Set;for(const t of ts){n+=t.length;c.add(n)}c.delete(n);return c}
const k={wtp:0,wpred:1,wgold:2,btp:3,bpred:4,bgold:5,stp:6,sgold:7,extra:8,miss:9,rows:10,knownTP:11,knownPred:12,knownGold:13,knownCorrect:14,knownN:15},z=()=>Array(16).fill(0),add=(a,b)=>b.forEach((v,i)=>a[i]+=v);
const baseDir='../T340-natural-distill-frozen',baseTag='b20-6101-ep4',base=model(baseDir,baseTag),baseP=await import(baseDir+'/packages/'+baseTag+'/runtime.mjs'),result={},roots={},checks={roundtrip:0,packedToken:0};
for(const seed of seeds)for(const arm of arms){
 const d='../T471-protected-residual-merge',tag='M-s'+seed+'-ep4',m=arm==='F0'?base:model(d,tag),p=arm==='F0'?baseP:await import(d+'/packages/'+tag+'/runtime.mjs');
 for(const author of authors){const tot=z();for(const r of rows.filter(x=>x.author===author)){
  const t=m.tokenize(r.text),q=p.tokenize(r.text);if(t.join('')!==r.text||JSON.stringify(t)!==JSON.stringify(q))throw Error('roundtrip/parity');
  checks.roundtrip++;checks.packedToken++;
  const pc=cuts(t),ps=new Set(spans(t).map(a=>a[0])),c=z();
  if(r.strict){if(r.shortTokens.join('')!==r.text)throw Error('gold');const gold=spans(r.shortTokens),gc=cuts(r.shortTokens),short=gold.filter(([_,w])=>w.length<=3);
   [gold.filter(([s])=>ps.has(s)).length,ps.size,gold.length,[...pc].filter(s=>gc.has(s)).length,pc.size,gc.size,short.filter(([s])=>ps.has(s)).length,short.length,[...pc].filter(s=>!gc.has(s)).length,[...gc].filter(s=>!pc.has(s)).length,1].forEach((v,i)=>c[i]=v);
  }else if(Object.hasOwn(r,'shortTokens'))throw Error('partial gold prohibited');
  for(const {offset,S}of r.trustedPositions){let b=+pc.has(offset);c[k.knownTP]+=+(b&&S);c[k.knownPred]+=b;c[k.knownGold]+=S;c[k.knownCorrect]+=+(b===S);c[k.knownN]++;}
  add(tot,c);const rr=roots[r.root]??={},sd=rr[seed]??={},v=sd[arm]??=z();add(v,c);
 }result[author+':'+seed+':'+arm]=tot;console.log(seed,arm,author);}
}
fs.writeFileSync('counts-private.json',JSON.stringify({results:result,rootCounts:roots,checks,k})+'\n',{flag:'wx'});
