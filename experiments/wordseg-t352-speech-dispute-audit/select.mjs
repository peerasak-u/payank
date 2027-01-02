import fs from 'node:fs';import {createHash} from 'node:crypto';
const src='../T350-speech-natural/';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(src+p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const accepted=new Map(read('accepted-private.jsonl').map(x=>[x.id,x]));
const hash=(id,at)=>createHash('sha256').update('T352-dispute-v1:'+id+':'+at).digest('hex');
function cuts(a){let t=0;return new Set(a.shortTokens.slice(0,-1).map(x=>t+=x.length))}
function around(tokens,at){let p=0;return tokens.map(t=>{let start=p;p+=t.length;return {t,start,end:p}}).filter(x=>x.end>=at-10&&x.start<=at+10).map(x=>x.t).join('|')}
const disputed=[];let checked=0;
for(let k=0;k<5;k++){
 const raw=read('raw-b'+k+'.jsonl'),A=new Map(read('review-b'+k+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+k+'b-private.jsonl').map(r=>[r.id,r]));
 for(const r of raw){checked++;const a=A.get(r.id),b=B.get(r.id);if(!a||!b||a.shortTokens.join('')!==r.text||b.shortTokens.join('')!==r.text)throw Error('input');
  const sa=cuts(a),sb=cuts(b),D=new Set([...sa,...sb].filter(x=>sa.has(x)!==sb.has(x)));const elig=new Set();for(const q of runs(r.text))if(q.thai)for(const {t}of features(q.text))elig.add(q.start+t);
  const x=accepted.get(r.id);for(const at of D)disputed.push({id:r.id,at,group:k,key:hash(r.id,at),eligible:elig.has(at),accepted:!!x,masked:!!x&&x.maskPositions.includes(at),aUnc:a.uncertaintyPositions.includes(at),bUnc:b.uncertaintyPositions.includes(at),ctx:r.text.slice(Math.max(0,at-18),at)+'⟦⟧'+r.text.slice(at,at+18),a:around(a.shortTokens,at),b:around(b.shortTokens,at)});
 }
}
disputed.sort((a,b)=>a.key.localeCompare(b.key));const sample=disputed.slice(0,40);
function stats(x){return {count:x.length,eligible:x.filter(r=>r.eligible).length,eligibleAccepted:x.filter(r=>r.eligible&&r.accepted).length,eligibleAcceptedMasked:x.filter(r=>r.eligible&&r.accepted&&r.masked).length,eligibleDropped:x.filter(r=>r.eligible&&!r.accepted).length,notEligible:x.filter(r=>!r.eligible).length,exactReviewerUncertainty:x.filter(r=>r.aUnc||r.bUnc).length}}
const summary={checkedRows:checked,population:stats(disputed),sample:stats(sample)};
fs.writeFileSync('selection-aggregate.json',JSON.stringify(summary,null,2)+'\n');fs.writeFileSync('sample-private.jsonl',sample.map(x=>JSON.stringify(x)).join('\n')+'\n');
console.log(summary);for(let [i,r]of sample.entries())console.log(i,r.ctx,'\tA',r.a,'\tB',r.b, 'mask',r.eligible,r.accepted,r.masked);
