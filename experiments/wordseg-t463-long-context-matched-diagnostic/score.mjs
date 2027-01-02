import fs from'node:fs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),ready=J('readiness-aggregate.json'),pack=J('pack-aggregate.json');
if(!ready.pass||fs.existsSync('counts-private.json'))throw Error('scope gate or already scored');
const rows=read('../T460-open-vocabulary-authoring/short-train-private.jsonl'),fitRows=J('../T446-capacity-ceiling/rows-private.json'),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),oldText=fitRows.map(r=>JSON.parse(raw[r.i]).text.normalize('NFC')).join('\0'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,arms=['D','R','A'],seeds=[6101,7103],authors=['A','B','C','D'];
const k={wtp:0,wpred:1,wgold:2,btp:3,bpred:4,bgold:5,ovtp:6,ovgold:7,stp:8,sgold:9,extra:10,miss:11,rows:12,knownTP:13,knownPred:14,knownGold:15,knownCorrect:16,knownN:17},zero=()=>Array(18).fill(0),add=(a,b)=>b.forEach((x,i)=>a[i]+=x);
function spans(ts){let n=0,a=[];for(const t of ts){if(t.trim())a.push([n+':'+(n+t.length),t]);n+=t.length}return a}
function cuts(ts){let n=0,s=new Set;for(const t of ts){n+=t.length;s.add(n)}s.delete(n);return s}
function model(dir,tag){const b=fs.readFileSync(dir+'/'+tag+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J(dir+'/packages/'+tag+'/result.json');return createModel(cfg,w)}
const results={},rootCounts={},checks={roundtrip:0,packedToken:0};
for(const author of authors){
 const held=rows.filter(r=>r.author===author),train=oldText+'\0'+rows.filter(r=>r.author!==author).map(r=>r.text.normalize('NFC')).join('\0'),s=ready.support.find(r=>r.held===author);if(held.length!==s.heldRows)throw Error('held count');
 for(const seed of seeds)for(const arm of arms){
  const dir=arm==='D'?'../T452-support-adaptive-qat':'.',tag=arm==='D'?'U-s'+seed+'-ep16':arm+'-f'+author+'-s'+seed+'-ep16',m=model(dir,tag),p=await import(dir+'/packages/'+tag+'/runtime.mjs'),tot=zero();
  for(const r of held){
   const v=m.tokenize(r.text),q=p.tokenize(r.text);if(v.join('')!==r.text||JSON.stringify(v)!==JSON.stringify(q))throw Error('parity');checks.roundtrip++;checks.packedToken++;
   const ps=new Set(spans(v).map(x=>x[0])),pc=cuts(v),counts=zero();
   if(r.strict){
    const g=spans(r.shortTokens),gold=cuts(r.shortTokens),ov=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&!train.includes(t.normalize('NFC'))),short=g.filter(([_,t])=>t.length<=3);
    const a=[g.filter(([z])=>ps.has(z)).length,ps.size,g.length,[...pc].filter(x=>gold.has(x)).length,pc.size,gold.size,ov.filter(([z])=>ps.has(z)).length,ov.length,short.filter(([z])=>ps.has(z)).length,short.length,[...pc].filter(x=>!gold.has(x)).length,[...gold].filter(x=>!pc.has(x)).length,1];a.forEach((c,i)=>counts[i]=c)
   }else if(Object.hasOwn(r,'shortTokens'))throw Error('partial gold prohibited');
   for(const {offset,S}of r.trustedPositions){const pred=+pc.has(offset);counts[k.knownTP]+=+(pred&&S);counts[k.knownPred]+=pred;counts[k.knownGold]+=S;counts[k.knownCorrect]+=+(pred===S);counts[k.knownN]++;}
   add(tot,counts);const a=rootCounts[r.root]??={},sd=a[seed]??={},v0=sd[arm]??=zero();add(v0,counts);
  }
  if(tot[k.ovgold]!==s.longOOV||tot[k.sgold]!==s.shortWords||tot[k.rows]!==s.heldStrictRows||tot[k.knownN]!==s.heldTrusted)throw Error('OOV support');results[author+':'+seed+':'+arm]=tot;console.log('completed',author,seed,arm);
 }
}
fs.writeFileSync('counts-private.json',JSON.stringify({results,rootCounts,checks,k})+'\n',{flag:'wx'});
