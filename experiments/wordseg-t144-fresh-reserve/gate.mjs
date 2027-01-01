import fs from 'node:fs';import crypto from 'node:crypto';
const R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const {runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const mode=process.argv[2];if(!['prepare','final'].includes(mode))throw Error('mode');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8')),lines=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),write=(p,rs)=>fs.writeFileSync(p,rs.map(r=>JSON.stringify(r)).join('\n')+(rs.length?'\n':''));
const raw=json('raw-map-private.json'),a=new Map,b=new Map,c=new Map;const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');if(sha('raw-map-private.json')!==json('split-aggregate.json').rawMapSha256)throw Error('frozen raw map hash mismatch');const grapheme=new Intl.Segmenter('und',{granularity:'grapheme'});
function load(side,m){for(let i=1;i<=6;i++)for(const r of lines('review-'+side+i+'.jsonl')){if(m.has(r.reviewId)||!raw[r.reviewId])throw Error('id');m.set(r.reviewId,r)}if(m.size!==Object.keys(raw).length)throw Error('coverage')}
load('a',a);load('b',b);
const eq=(a,b)=>a.size===b.size&&[...a].every(p=>b.has(p));const subset=(a,b)=>[...a].every(p=>b.has(p));const xor=(a,b)=>new Set([...a].filter(p=>!b.has(p)).concat([...b].filter(p=>!a.has(p))));const union=(a,b)=>new Set([...a,...b]);const sorted=a=>[...a].sort((x,y)=>x-y);
function grammar(text){const positions=new Set,blocked=new Set,graphemes=new Set([...grapheme.segment(text)].map(x=>x.index));graphemes.add(text.length);for(const r of runs(text))if(r.thai)for(let i=1;i<r.text.length;i++)(legal(r.text,i)&&graphemes.has(r.start+i)?positions:blocked).add(r.start+i);for(let i=1;i<text.length;i++)if(!graphemes.has(i))blocked.add(i);return{positions,blocked}}
function parse(s,text,blocked){if(typeof s!=='string')throw Error('missing annotation');const ts=s.split('|');if(ts.join('')!==text||ts.some(t=>!t||(/\p{White_Space}/u.test(t)&&/\P{White_Space}/u.test(t))))throw Error('invalid reconstruction/space');let p=0;const z=new Set;for(const t of ts){p+=t.length;if(blocked.has(p)||(/\p{M}/u.test(text.slice(p,p+2).match(/^./u)?.[0]??''))||(/\p{White_Space}/u.test(text[p-1]??'')&&/\p{White_Space}/u.test(text[p]??''))||(p<text.length&&text.charCodeAt(p-1)>=0xd800&&text.charCodeAt(p-1)<=0xdbff&&text.charCodeAt(p)>=0xdc00&&text.charCodeAt(p)<=0xdfff))throw Error('illegal cut');z.add(p)}return z}
function annotation(q,t,g){if(!q||!['high','uncertain'].includes(q.confidence))throw Error('confidence');const s=parse(q.short,t,g.blocked),l=parse(q.long,t,g.blocked);if(!subset(l,s))throw Error('non-nested');return{s,l,confidence:q.confidence}}
function tokens(t,cs){let p=0;return sorted(cs).map(q=>{const v=t.slice(p,q);p=q;return v})}
const candidate=[],rejected=[],stats={};const count=k=>stats[k]=(stats[k]??0)+1;
for(const[k,r]of Object.entries(raw)){try{const g=grammar(r.text),A=annotation(a.get(k),r.text,g),B=annotation(b.get(k),r.text,g);let agree=eq(A.s,B.s)&&eq(A.l,B.l);const st={key:k,r,g,A,B,agree};candidate.push(st);count('bothLegal');if(agree)count('bothExact');if(A.confidence!=='high'||B.confidence!=='high')count('uncertainAB');}catch(e){rejected.push({id:r.id,reason:e.message,partition:r.partition});count('invalidAB')}}
if(mode==='prepare'){
 const need=candidate.filter(v=>v.r.partition!=='train'||!v.agree||v.A.confidence!=='high'||v.B.confidence!=='high');
 const map={},groups=[[],[],[],[],[],[]];need.sort((a,b)=>crypto.createHash('sha256').update('T84-C:'+a.r.textSha256).digest('hex').localeCompare(crypto.createHash('sha256').update('T84-C:'+b.r.textSha256).digest('hex')));
 for(let i=0;i<need.length;i++){const v=need[i],id='C'+String(i+1).padStart(4,'0');map[id]=v.key;groups[i%6].push({reviewId:id,text:v.r.text})}
 groups.forEach((g,i)=>write('third-raw-'+(i+1)+'.jsonl',g));fs.writeFileSync('third-map-private.json',JSON.stringify(map));const report={scope:'Blind C for every fit/held item, disagreement or uncertainty; no labels shown, split frozen.',...stats,third:need.length,groups:groups.map(g=>g.length),thirdMapSha256:sha('third-map-private.json')};fs.writeFileSync('dual-aggregate.json',JSON.stringify(report,null,2));console.log(report);process.exit(0)
}
if(sha('third-map-private.json')!==json('dual-aggregate.json').thirdMapSha256)throw Error('frozen third map hash mismatch');const cm=json('third-map-private.json');for(let i=1;i<=6;i++)for(const r of lines('third-review-'+i+'.jsonl')){const k=cm[r.reviewId];if(!k||c.has(k))throw Error('third map');c.set(k,r)}if(c.size!==Object.keys(cm).length)throw Error('third coverage');
let out=[],diagnostic=[];const by={};let nonThaiDisputes=0;for(const v of candidate){const{k,r,g,A,B,agree}= {...v,k:v.key};try{
 let s=A.s,l=A.l,sm=xor(A.s,B.s),lm=xor(A.l,B.l);let q=c.get(k);let C=q?annotation(q,r.text,g):null;
 // A, B or C genuine uncertainty cannot be overruled. Holdout needs three exact nested high labels.
 if(A.confidence!=='high'||B.confidence!=='high'||C?.confidence==='uncertain')throw Error('review uncertainty');
 if(r.partition!=='train'){
  if(!C)throw Error('evaluation missing C');
  if(!agree||!eq(C.s,A.s)||!eq(C.l,A.l)){
   sm=union(sm,xor(A.s,C.s));lm=union(lm,xor(A.l,C.l));
   const sm0=new Set(sm),lm0=new Set(lm);for(const p of union(sm0,lm0))if((!s.has(p)||sm0.has(p))&&(l.has(p)||lm0.has(p))){sm.add(p);lm.add(p)}
   const n=g.positions.size, stable=m=>n-[...m].filter(p=>g.positions.has(p)).length;
   if(n>0&&stable(sm)/n>=.85&&stable(lm)/n>=.85){
    const short=tokens(r.text,s),long=tokens(r.text,l);
    diagnostic.push({...r,reviewId:k,tokens:short,longTokens:long,maskPositions:sorted(sm),shortMaskPositions:sorted(sm),longMaskPositions:sorted(lm),legalPositions:n,reviewStatus:'diagnostic_partial_no_whole_word_gold'});
   }
   throw Error('evaluation not unanimous')
  }
 }else if(C){
  sm=union(sm,xor(A.s,C.s));lm=union(lm,xor(A.l,C.l));
 }
 const sm0=new Set(sm),lm0=new Set(lm);for(const p of union(sm0,lm0))if((!s.has(p)||sm0.has(p))&&(l.has(p)||lm0.has(p))){sm.add(p);lm.add(p)}
 nonThaiDisputes+=[...union(sm,lm)].filter(p=>!g.positions.has(p)).length;
 const enough=m=>{const n=g.positions.size,h=[...m].filter(p=>g.positions.has(p)).length;return n>0&&n-h>0&&((n-h)/n>=.85||(n<=10&&h<=2))};if(!enough(sm)||!enough(lm))throw Error('mask budget');
 const short=tokens(r.text,s),long=tokens(r.text,l);annotation({short:short.join('|'),long:long.join('|'),confidence:'high'},r.text,g);
 out.push({...r,reviewId:k,tokens:short,longTokens:long,short:short.join('|'),long:long.join('|'),maskPositions:sorted(sm),shortMaskPositions:sorted(sm),longMaskPositions:sorted(lm),legalPositions:g.positions.size,reviewStatus:sm.size||lm.size?'partial':'exact'});const d=by[r.partition]??={rows:0,long80plus:0,partial:0};d.rows++;d.long80plus+=[...r.text].length>=80;d.partial+=Boolean(sm.size||lm.size);
 }catch(e){rejected.push({id:r.id,partition:r.partition,reason:e.message});count('reject:'+e.message)}}
if(out.length+rejected.length!==Object.keys(raw).length)throw Error('count');const acceptance={};for(const r of Object.values(raw)){const key=r.partition+':'+r.source+':'+([...r.text].length>=80?'long':'short');(acceptance[key]??={total:0,accepted:0}).total++}for(const r of out){const key=r.partition+':'+r.source+':'+([...r.text].length>=80?'long':'short');acceptance[key].accepted++}
write('dataset-final-private.jsonl',out);write('diagnostic-partial-private.jsonl',diagnostic);write('quarantine-private.jsonl',rejected);const report={scope:'Strict nested annotation gate; evaluation requires three identical high labels, training masks all A/B/C disagreements without majority override; non-Thai disputed positions counted separately (only legal Thai positions trained); subjective uncertainty quarantined. AI agreement is not human gold; report acceptance to avoid obscuring evaluation selection bias.',stats,byPartition:by,acceptance,nonThaiDisputes,accepted:out.length,quarantined:rejected.length,third:c.size,partialDiagnostic:{rows:diagnostic.length,fit:diagnostic.filter(r=>r.partition==='fit').length,held:diagnostic.filter(r=>r.partition==='held').length,long80plus:diagnostic.filter(r=>[...r.text].length>=80).length,scope:'Separate stable-position boundary diagnostic only; never train or whole-sentence Word F1.'},sha256:crypto.createHash('sha256').update(fs.readFileSync('dataset-final-private.jsonl')).digest('hex')};fs.writeFileSync('quality-aggregate.json',JSON.stringify(report,null,2));console.log(report);
