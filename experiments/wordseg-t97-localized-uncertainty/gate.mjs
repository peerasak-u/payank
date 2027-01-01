import fs from'node:fs';const P=process.cwd(),D='../payank-t92-contrast-coverage',R=process.env.PAYANK_WORKDIR||process.cwd();
const{runs,legal}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const ls=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const raw=json(D+'/raw-map-private.json'),map=json('map-private.json'),inputs=ls('adjudication-input-private.jsonl'),a=new Map(ls('localize-1.jsonl').map(r=>[r.reviewId,r])),b=new Map(ls('localize-2.jsonl').map(r=>[r.reviewId,r]));
if(a.size!==inputs.length||b.size!==inputs.length||inputs.length!==Object.keys(map).length)throw Error('coverage');
const union=(a,b)=>new Set([...a,...b]),xor=(a,b)=>new Set([...a].filter(x=>!b.has(x)).concat([...b].filter(x=>!a.has(x)))),sorted=x=>[...x].sort((a,b)=>a-b),seg=new Intl.Segmenter('und',{granularity:'grapheme'});
const cuts=(s,t,legal)=>{const ts=s.split('|');if(ts.join('')!==t||ts.some(x=>!x||(/\s/u.test(x)&&/\S/u.test(x))))throw Error('roundtrip/space');let p=0,out=new Set;for(const x of ts){p+=x.length;if(!legal.has(p))throw Error('EGC');out.add(p)}return{ts,out}};
function span(t,r){if(!r||typeof r.text!=='string'||!r.text||!Number.isInteger(r.occurrence)||r.occurrence<0)throw Error('span');let start=-1;for(let i=0;i<=r.occurrence;i++){start=t.indexOf(r.text,start+1);if(start<0)throw Error('span absent')}return[start,start+r.text.length]}
let out=[],reject=[],m={};for(const x of inputs){try{const r=raw[map[x.reviewId]],t=x.text;if(r.partition!=='train'||r.text!==t)throw Error('partition');let A=a.get(x.reviewId),B=b.get(x.reviewId);if(A?.decision!=='localize'||B?.decision!=='localize'||!A.ranges?.length||!B.ranges?.length)throw Error('not localized by both');
 const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);const pos=new Set,blocked=new Set;for(const q of runs(t))if(q.thai)for(let i=1;i<q.text.length;i++)(legal(q.text,i)&&egc.has(q.start+i)?pos:blocked).add(q.start+i)
 let s0,l0,sm=new Set,lm=new Set;
 for(const rev of x.reviews){const s=cuts(rev.short,t,egc),l=cuts(rev.long,t,egc);if([...l.out].some(p=>!s.out.has(p))||[...s.out,...l.out].some(p=>blocked.has(p)))throw Error('illegal annotation');
 if(!s0){s0=s;l0=l}else{sm=union(sm,xor(s0.out,s.out));lm=union(lm,xor(l0.out,l.out))}}
 const regions=[...A.ranges,...B.ranges].map(q=>span(t,q));
 // Mask both criteria at every legal boundary inside and at both ends of each independently localized region.
 for(const[start,end]of regions){for(const p of pos)if(p>=start&&p<=end){sm.add(p);lm.add(p)}}
 // If a disputed short boundary can conflict with a long cut, omit both criteria. No majority voting.
 const u=union(sm,lm);for(const p of u)if((!s0.out.has(p)||sm.has(p))&&(l0.out.has(p)||lm.has(p))){sm.add(p);lm.add(p)}
 const n=pos.size,ns=[...sm].filter(p=>pos.has(p)).length,nl=[...lm].filter(p=>pos.has(p)).length;
 if(n===0||!((n-ns)/n>=.85&&(n-nl)/n>=.85))throw Error('localized mask budget');
 if(!ns&&!nl)throw Error('no legal positions masked');
 out.push({...r,tokens:s0.ts,longTokens:l0.ts,maskPositions:sorted(sm),shortMaskPositions:sorted(sm),longMaskPositions:sorted(lm),legalPositions:n,reviewStatus:'localized_uncertainty_masked',source:'T97-localized'});
 }catch(e){reject.push({reviewId:x.reviewId,reason:e.message});m[e.message]=(m[e.message]??0)+1}}
const res={scope:'Pilot: prior strict T92 train-only uncertainty quarantine reviewed by two independent post-blind localization reviewers. Union of all reviewer disagreements and both localized regions, omit both criteria, no majority label. Require >=85% legal stable per task. Prior v9 unchanged.',rows:inputs.length,accepted:out.length,quarantined:reject.length,reason:m,supervisedShort:out.reduce((s,r)=>s+r.legalPositions-r.shortMaskPositions.length,0),supervisedLong:out.reduce((s,r)=>s+r.legalPositions-r.longMaskPositions.length,0)};
fs.writeFileSync('recovered-train-private.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+(out.length?'\n':''));fs.writeFileSync('rejected-private.jsonl',reject.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('quality-aggregate.json',JSON.stringify(res,null,2)+'\n');console.log(res)
