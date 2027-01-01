import fs from'node:fs';import crypto from'node:crypto';
const P=process.cwd(),R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const {runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const map=JSON.parse(fs.readFileSync('raw-map-private.json'));
const raw=[], A=new Map,B=new Map,C=new Map;const rows=f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}s.delete(i);return s};
const make=(t,cs)=>{let last=0,a=[];for(const x of [...cs].sort((a,b)=>a-b)){if(x<=last||x>=t.length)throw Error('bad cut');a.push(t.slice(last,x));last=x}a.push(t.slice(last));return a};
const egc=t=>new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(x=>x.index));
const allLegal=t=>{const s=new Set;for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)if(legal(q.text,i))s.add(q.start+i);return s;};
function okay(r,t){if(!r||!['high','uncertain'].includes(r.confidence))return false;
 const s=r.shortTokens,l=r.longTokens;
 if(!Array.isArray(s)||!Array.isArray(l)||s.join('')!==t||l.join('')!==t||[...s,...l].some(x=>!x||(x.trim()&&/\s/u.test(x))))return false;
 const c=cuts(s),d=cuts(l),e=egc(t);const blocked=new Set;for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)if(!legal(q.text,i))blocked.add(q.start+i);return [...d].every(x=>c.has(x))&&[...c].every(x=>e.has(x)&&!blocked.has(x));}
for(let i=1;i<=5;i++){const b=rows('raw-batch-'+i+'.jsonl'),a=rows('review-A'+i+'.jsonl'),c=rows('review-B'+i+'.jsonl'),d=rows('review-C'+i+'.jsonl');if(a.length!==b.length||c.length!==b.length||d.length!==b.length)throw Error('batch size');for(const row of b)raw.push(row);
 for(const [list,store]of [[a,A],[c,B],[d,C]])for(const x of list){if(store.has(x.reviewId)||!b.some(r=>r.reviewId===x.reviewId))throw Error('review id');store.set(x.reviewId,x)}}
if(raw.length!==Object.keys(map).length||A.size!==raw.length||B.size!==raw.length||C.size!==raw.length)throw Error('coverage');
const byId=new Map,stats={rows:raw.length,invalidRows:0,uncertainRows:0,reviewerDisagree:0,coherentOpposite:0,candidatePositions:0,nonlegalOrMasked:0,agreedPositions:0,shortChanges:0,longChanges:0,changedRows:0};
const oldAgree=new Map(),oldAgreeMatched=new Map(),newAgree=new Map();
for(const {reviewId,text} of raw){
 const m=map[reviewId],o=m.original,a=A.get(reviewId),b=B.get(reviewId),c=C.get(reviewId);if(o.text!==text||o.partition!=='train')throw Error('source mismatch');
 const s=cuts(o.tokens),l=cuts(o.longTokens),sm=new Set([...(o.maskPositions||[]),...(o.shortMaskPositions||[])]),lm=new Set(o.longMaskPositions||[]);const le=allLegal(text),e=egc(text);
 let valid=okay(a,text)&&okay(b,text)&&okay(c,text);if(!valid)stats.invalidRows++;
 let high=valid&&a.confidence==='high'&&b.confidence==='high'&&c.confidence==='high';if(valid&&!high)stats.uncertainRows++;
 const as=valid?cuts(a.shortTokens):null,al=valid?cuts(a.longTokens):null,bs=valid?cuts(b.shortTokens):null,bl=valid?cuts(b.longTokens):null,cs=valid?cuts(c.shortTokens):null,cl=valid?cuts(c.longTokens):null;
 const targets=new Map;
 for(const c of m.candidates){const at=Array.from(text).slice(0,c.position).join('').length;const pos=targets.get(at)??[];pos.push(c);targets.set(at,pos)}
 let changed=false;
 for(const[at,items]of targets){stats.candidatePositions++;if(!le.has(at)||!e.has(at)||sm.has(at)||lm.has(at)){stats.nonlegalOrMasked++;continue}
  for(const item of items){if(+(item.criterion==='S'?s:l).has(at)!==item.oldCut)throw Error('old cut conversion mismatch');(oldAgree.get(item.groupId)??oldAgree.set(item.groupId,new Set).get(item.groupId)).add(item.oldCut)}
  // A/B/C must agree on both nested criteria for an exact correction. No old labels are a vote.
  const exact=high&&as.has(at)===bs.has(at)&&as.has(at)===cs.has(at)&&al.has(at)===bl.has(at)&&al.has(at)===cl.has(at);
  if(!exact){stats.reviewerDisagree++;continue;} // no silent change to existing labels; unresolved separately
  stats.agreedPositions++;for(const item of items)(oldAgreeMatched.get(item.groupId)??oldAgreeMatched.set(item.groupId,new Set).get(item.groupId)).add(item.oldCut);const ns=as.has(at),nl=al.has(at);
  if(ns!==s.has(at)){ns?s.add(at):s.delete(at);stats.shortChanges++;changed=true;}
  if(nl!==l.has(at)){nl?l.add(at):l.delete(at);stats.longChanges++;changed=true;}
  for(const item of items)(newAgree.get(item.groupId)??newAgree.set(item.groupId,new Set).get(item.groupId)).add(+(item.criterion==='S'?ns:nl));
 }
 if([...l].some(x=>!s.has(x)))throw Error('nested after correction');
 if(changed){stats.changedRows++;byId.set(o.id,{...o,tokens:make(text,s),longTokens:make(text,l)})}
}
const input='../payank-t121-active-growth/clean-train-private.jsonl',orig=rows(input),out=orig.map(r=>byId.get(r.id)??r);if(out.length!==orig.length||byId.size!==stats.changedRows||out.some(r=>r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text))throw Error('corpus invariants');
fs.writeFileSync('corrected-train-private.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n');
stats.oldOpposingGroups=[...oldAgree.values()].filter(s=>s.size>1).length;stats.oldOpposingAmongAgreedGroups=[...oldAgreeMatched.values()].filter(s=>s.size>1).length;stats.newOpposingAmongAgreedGroups=[...newAgree.values()].filter(s=>s.size>1).length;stats.note='Candidate positions only; strict unanimous high S/L joint agreement; all other labels unchanged. Groups remaining opposing among agreed positions may reflect legitimate context differences. No overall accuracy claim. Control has identical training positions and rows. Reviewer disagreement is unresolved, not counted as corrected.';
stats.correctedSha256=crypto.createHash('sha256').update(fs.readFileSync('corrected-train-private.jsonl')).digest('hex');fs.writeFileSync('gate-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
