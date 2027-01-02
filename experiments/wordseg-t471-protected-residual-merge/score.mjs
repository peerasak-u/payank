import fs from'node:fs';import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse);
const raw=read('../rebuild/v13-private.jsonl'),ids=J('../T446-capacity-ceiling/rows-private.json');
function cuts(ts){const c=new Set;let n=0;for(const t of ts){n+=t.length;c.add(n)}c.delete(n);return c}
function spans(ts){const a=new Set;let n=0;for(const t of ts){if(t.trim())a.add(n+':'+(n+t.length));n+=t.length}return a}
const old=ids.map(x=>{const r=raw[x.i],mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),c=cuts(r.tokens),p=[];for(const run of runs(r.text))if(run.thai)for(const{t}of features(run.text)){let k=run.start+t;if(!mask.has(k))p.push({offset:k,S:+c.has(k)})}return{text:r.text,strict:x.strict,tokens:x.strict?r.tokens:undefined,positions:p}});
const fresh=read('../T456-short-only-authoring/short-train-private.jsonl').map(r=>({text:r.text,strict:r.strict,tokens:r.shortTokens,positions:r.trustedPositions}));
if(old.reduce((s,r)=>s+r.positions.length,0)!==55243||fresh.reduce((s,r)=>s+r.positions.length,0)!==15481)throw Error('scope');
function model(dir,tag,bprefix=tag){const b=fs.readFileSync(dir+'/'+bprefix+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J(dir+'/packages/'+tag+'/result.json');return{m:createModel(cfg,w),cfg,w}}
const base=model('../T340-natural-distill-frozen','b20-6101-ep4'),baseP=await import('../T340-natural-distill-frozen/packages/b20-6101-ep4/runtime.mjs');
const models=[{name:'F0',...base,p:baseP}];
for(const a of ['M'])for(const seed of [6101,7103]){const tag=a+'-s'+seed+'-ep4';models.push({name:tag,...model('.',tag),p:await import('./packages/'+tag+'/runtime.mjs')})}
function nativeGaps(m,r){const z=new Map;for(const run of runs(r.text))if(run.thai){const v=m.boundary(run.text);for(const {t}of features(run.text))z.set(run.start+t,v[t])}return z}
const f1=(a,b,c)=>200*a/(b+c),results={};let parity=0,native=0;
for(const x of models){const s={};
 for(const [domain,rows]of [['old',old],['new',fresh]]){let wtp=0,wpred=0,wgold=0,btp=0,bpred=0,bgold=0,extra=0,miss=0,knownTP=0,knownPred=0,knownGold=0,agreement=0,nKnown=0;
  for(const r of rows){const a=x.m.tokenize(r.text),p=x.p.tokenize(r.text);if(a.join('')!==r.text||JSON.stringify(a)!==JSON.stringify(p))throw Error('token parity');parity++;if(domain==='old'&&JSON.stringify(a)!==JSON.stringify(base.m.tokenize(r.text)))throw Error('old token changed');
   const pc=cuts(a),g=nativeGaps(x.m,r),g0=nativeGaps(base.m,r);
   for(const v of r.positions){const k=v.offset;if(!Number.isFinite(g.get(k))||!Number.isFinite(g0.get(k)))throw Error('native');native++;let b=+pc.has(k);knownTP+=+(b&&v.S);knownPred+=b;knownGold+=v.S;agreement+=+((g.get(k)>-.3)===(g0.get(k)>-.3));nKnown++;}
   if(r.strict){const gs=spans(r.tokens),ps=spans(a),gc=cuts(r.tokens);for(const q of gs)wtp+=+ps.has(q);wpred+=ps.size;wgold+=gs.size;for(const q of pc){btp+=+gc.has(q);extra+=+!gc.has(q)}for(const q of gc)miss+=+!pc.has(q);bpred+=pc.size;bgold+=gc.size;}
  }
  s[domain]={wordF1:f1(wtp,wpred,wgold),boundaryF1:f1(btp,bpred,bgold),trustedGapF1:f1(knownTP,knownPred,knownGold),baselineNativeDecisionAgreement:100*agreement/nKnown,extra,miss,nKnown};
 }
 results[x.name]=s;console.log(x.name,s);
}
fs.writeFileSync('result-aggregate.json',JSON.stringify({scope:'all fit-only behavior, no independent eval or official',results,parity,native},null,2)+'\n',{flag:'wx'});
