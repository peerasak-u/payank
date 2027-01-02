import fs from'node:fs';import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';import{createModel as normal}from'../T342-seed-soup/runtime-rounded/runtime.mjs';import{createModel as signed}from'./runtime-signed.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),ready=J('../T446-capacity-ceiling/readiness-aggregate.json'),pack=J('pack-aggregate.json');
if(!ready.pass||fs.existsSync('counts-private.json'))throw Error('scope gate or already scored');
const ids=J('../T446-capacity-ceiling/rows-private.json'),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,arms=['D','S'],seeds=[6101,7103],authors=[0,1,2];
const rows=ids.map(r=>{let z=JSON.parse(raw[r.i]),mask=new Set([...(z.maskPositions||[]),...(z.shortMaskPositions||[]),...(z.longMaskPositions||[])]),pos=[],n=0,cs=new Set;if(z.tokens.join('')!==z.text||r.strict!==!mask.size)throw Error('gold geometry');for(const t of z.tokens){n+=t.length;cs.add(n)};for(const run of runs(z.text))if(run.thai)for(const {t}of features(run.text)){let k=run.start+t;if(!mask.has(k))pos.push({offset:k,S:+cs.has(k)})}return{...r,text:z.text,author:r.fold,shortTokens:r.strict?z.tokens:undefined,trustedPositions:pos}});
const k={wtp:0,wpred:1,wgold:2,btp:3,bpred:4,bgold:5,ovtp:6,ovgold:7,stp:8,sgold:9,extra:10,miss:11,rows:12,knownTP:13,knownPred:14,knownGold:15,knownCorrect:16,knownN:17},zero=()=>Array(18).fill(0),add=(a,b)=>b.forEach((x,i)=>a[i]+=x);
function spans(ts){let n=0,a=[];for(const t of ts){if(t.trim())a.push([n+':'+(n+t.length),t]);n+=t.length}return a}
function cuts(ts){let n=0,s=new Set;for(const t of ts){n+=t.length;s.add(n)}s.delete(n);return s}
function model(dir,tag){const b=fs.readFileSync(dir+'/'+tag+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J(dir+'/packages/'+tag+'/result.json');return {m:(tag[0]==='S'?signed:normal)(cfg,w),cfg,w}}
const results={},rootCounts={},checks={roundtrip:0,packedToken:0,exactLogits:0};function sign(k,j){let z=(k^Math.imul(j+1,0x9e3779b9))>>>0;z=Math.imul(z^(z>>>16),0x7feb352d)>>>0;z=Math.imul(z^(z>>>15),0x846ca68b)>>>0;return((z^(z>>>16))>>>31)?-1:1}
for(const author of authors){
 const held=rows.filter(r=>r.author===author),train=rows.filter(r=>r.author!==author).map(r=>r.text.normalize('NFC')).join('\0'),s=ready.support.find(r=>r.held===author);if(held.length!==ids.filter(x=>x.fold===author).length)throw Error('held count');
 for(const seed of seeds)for(const arm of arms){
  const dir=arm==='D'?'../T464-reverse-transfer-diagnostic':'.',tag=arm+'-f'+author+'-s'+seed+'-ep16',{m,cfg,w}=model(dir,tag),p=await import(dir+'/packages/'+tag+'/runtime.mjs'),tot=zero();
  for(const r of held){
   const v=m.tokenize(r.text),q=p.tokenize(r.text);if(v.join('')!==r.text||JSON.stringify(v)!==JSON.stringify(q))throw Error('parity');checks.roundtrip++;checks.packedToken++;for(const run of runs(r.text))if(run.thai){const z=m.boundary(run.text);for(const {t,f}of features(run.text)){let total=0;for(let j=0;j<31;j++)total+=w[f[j]]*(arm==='S'?sign(f[j],j):1);if(z[t]!==Math.fround(total*cfg.scale+cfg.bias))throw Error('logit mismatch');checks.exactLogits++}}
   const ps=new Set(spans(v).map(x=>x[0])),pc=cuts(v),counts=zero();
   if(r.strict){
    const g=spans(r.shortTokens),gold=cuts(r.shortTokens),ov=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&!train.includes(t.normalize('NFC'))),short=g.filter(([_,t])=>t.length<=3);
    const a=[g.filter(([z])=>ps.has(z)).length,ps.size,g.length,[...pc].filter(x=>gold.has(x)).length,pc.size,gold.size,ov.filter(([z])=>ps.has(z)).length,ov.length,short.filter(([z])=>ps.has(z)).length,short.length,[...pc].filter(x=>!gold.has(x)).length,[...gold].filter(x=>!pc.has(x)).length,1];a.forEach((c,i)=>counts[i]=c)
   }else if(r.shortTokens!==undefined)throw Error('partial gold prohibited');
   for(const {offset,S}of r.trustedPositions){const pred=+pc.has(offset);counts[k.knownTP]+=+(pred&&S);counts[k.knownPred]+=pred;counts[k.knownGold]+=S;counts[k.knownCorrect]+=+(pred===S);counts[k.knownN]++;}
   add(tot,counts);const a=rootCounts[r.root]??={},sd=a[seed]??={},v0=sd[arm]??=zero();add(v0,counts);
  }
  if(tot[k.ovgold]!==s.longOOV||tot[k.sgold]!==s.short||tot[k.rows]!==s.strict)throw Error('OOV support');results[author+':'+seed+':'+arm]=tot;console.log('completed',author,seed,arm);
 }
}
fs.writeFileSync('counts-private.json',JSON.stringify({results,rootCounts,checks,k})+'\n',{flag:'wx'});
