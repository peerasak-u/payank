import fs from 'node:fs';import crypto from 'node:crypto';import{pathToFileURL}from'node:url';import path from'node:path';
const P=process.cwd(),decision=JSON.parse(fs.readFileSync('result-aggregate.json')),gate=JSON.parse(fs.readFileSync('../payank-t155-guideline-data/gate-aggregate.json'));
if(!decision.eligible||decision.heldCandidate!=='guideline6101-ep2'||!decision.pairs.every(r=>r.dataDeltaPP>0&&r.guidelineBytes<=60219)||decision.meanDataDeltaPP<.2)throw Error('no preregistered challenger');
if(fs.existsSync('held-aggregate.json'))throw Error('held already scored, never rerun for selection');
const f='../payank-t155-guideline-data/held-strict-private.jsonl';if(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==gate.heldSha256)throw Error('held checksum');
const rows=fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
if(rows.length!==gate.heldStrict||rows.some(r=>r.partition!=='held'||!r.family||r.tokens.join('')!==r.text))throw Error('held invariants');
const a='repeat6101-ep2',b='guideline6101-ep2',ids=[a,b];
const spans=ts=>{let p=0,s=new Set;for(const t of ts){if(t.trim())s.add(p+':'+(p+t.length));p+=t.length}return s};
const cts={};for(const id of ids){const d=P+'/trimmed/'+id,{tokenize}=await import(pathToFileURL(d+'/node-loader.mjs'));cts[id]=rows.map(r=>{const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');let a=spans(p),b=spans(r.tokens);return[[...a].filter(k=>b.has(k)).length,a.size,b.size]})}
const f1=c=>2*c[0]/Math.max(1,c[1]+c[2]);
function score(id,indices){let all=[0,0,0],by={};for(const i of indices){const z=cts[id][i],r=rows[i],c=by[r.source]??=[0,0,0];for(let j=0;j<3;j++){c[j]+=z[j];all[j]+=z[j]}}
 const macro=Object.values(by).reduce((s,c)=>s+f1(c),0)/Object.keys(by).length,micro=f1(all);return{micro,macro,objective:(macro+micro)/2,rows:indices.length}}
const groups={};for(let i=0;i<rows.length;i++){let r=rows[i],s=groups[r.source]??={};(s[r.family]??=[]).push(i)}
const g=Object.values(groups).map(x=>Object.values(x));
let seed=1562027;function rng(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const ds=[];for(let j=0;j<1000;j++){let idx=[];for(const src of g)for(let k=0;k<src.length;k++)idx.push(...src[Math.floor(rng()*src.length)]);ds.push(100*(score(b,idx).objective-score(a,idx).objective))}ds.sort((a,b)=>a-b);
const full=rows.map((_,i)=>i),ctrl=score(a,full),newM=score(b,full);const x={scope:'One predesignated seed 6101 data-vs-repeat comparison on strictly agreed original held family reserve. Stratified paired family bootstrap 1000. Not broad or human gold. Never train or tune here; no promotion.',control:a,challenger:b,rows:rows.length,families:g.reduce((s,x)=>s+x.length,0),controlMetrics:ctrl,challengerMetrics:newM,deltaPP:100*(newM.objective-ctrl.objective),bootstrap95PP:[ds[25],ds[974]]};
fs.writeFileSync('held-aggregate.json',JSON.stringify(x,null,2)+'\n');console.log(JSON.stringify(x));
