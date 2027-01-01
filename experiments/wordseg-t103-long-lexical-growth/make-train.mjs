import fs from 'node:fs';import crypto from 'node:crypto';
const R=process.env.PAYANK_WORKDIR||process.cwd();
const {runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
let out=[],removed=[],count={};const seen=new Set();const overlap=new Set(fs.existsSync("leakage-quarantine-private.json")?JSON.parse(fs.readFileSync("leakage-quarantine-private.json","utf8")).map(r=>r.id):[]);
for(const [file,cohort]of [['../payank-t101-diverse-growth/clean-train-private.jsonl','T101-clean-v10'],['../payank-t99-long-lexical-coverage/dataset-final-private.jsonl','T99-long-lexical'],['../payank-t97-localized-uncertainty/recovered-train-private.jsonl','T97-localized']]){
const rows=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse);for(const r of rows){if(r.partition!=='train')continue;try{
 if(overlap.has(r.id))throw Error('raw-text overlap');
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');
 const cuts=x=>{let n=0;return new Set(x.map(t=>{if(!t||(/\s/u.test(t)&&/\S/u.test(t)))throw Error('whitespace');n+=t.length;return n}))};const s=cuts(r.tokens),l=cuts(r.longTokens);
 if([...l].some(x=>!s.has(x)))throw Error('nesting');
 const pos=new Set,blocked=new Set;for(const a of runs(r.text))if(a.thai)for(let i=1;i<a.text.length;i++)(legal(a.text,i)?pos:blocked).add(a.start+i);
 if([...s,...l].some(x=>blocked.has(x)))throw Error('illegal boundary');
 const sm=r.shortMaskPositions??r.maskPositions??[],lm=r.longMaskPositions??[];if([...sm,...lm].some(x=>blocked.has(x)||x<=0||x>=r.text.length))throw Error('illegal mask');
 const n=pos.size, enough=m=>{let c=new Set(m.filter(p=>pos.has(p))).size;return n>0&&n-c>0&&((n-c)/n>=.85||(n<=10&&c<=2))};if(!enough(sm)||!enough(lm))throw Error('mask budget');
 const h=crypto.createHash('sha256').update(r.text.replace(/\s+/gu,'')).digest('hex');if(seen.has(h))throw Error('duplicate normalized text');seen.add(h);
 out.push({...r,source:cohort,priorSource:r.source,contextSource:r.contextSource??r.priorSource??r.source,maskPositions:sm,shortMaskPositions:sm,longMaskPositions:lm,legalPositions:n});count[cohort]=(count[cohort]??0)+1;
 }catch(e){removed.push({id:r.id,cohort,reason:e.message})}}
}
const report={scope:'Strict v11: preserve v10 control; add T99 long lexical family clean train and two T97 localized uncertainty train-only rows. No old weak labels.',rows:out.length,by_source:count,chars:out.reduce((a,r)=>a+r.text.length,0),shortMasked:out.reduce((a,r)=>a+r.shortMaskPositions.length,0),longMasked:out.reduce((a,r)=>a+r.longMaskPositions.length,0),quarantined:removed.reduce((a,r)=>(a[r.reason]=(a[r.reason]??0)+1,a),{})};
fs.writeFileSync('clean-train-private.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('quarantine-private.jsonl',removed.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('clean-aggregate.json',JSON.stringify(report,null,2)+'\n');console.log(report);
