import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const P=process.cwd(),W=path.dirname(P),dec=JSON.parse(fs.readFileSync('result-aggregate.json')),frozen=JSON.parse(fs.readFileSync(W+'/payank-t159-wisesight-human-reserve/narrow-aggregate.json'));
if(!dec.eligible||dec.heldCandidate!=='natural6101-ep2'||!dec.pairs.every(r=>r.dataDeltaPP>0&&r.naturalBytes<=60219)||dec.meanDataDeltaPP<.2)throw Error('no eligible challenger');
if(fs.existsSync('human-held-aggregate.json')||fs.existsSync('human-held-opened.flag'))throw Error('sentinel already opened');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if(dec.preregisterSHA256!==sha(P+'/preregister.json'))throw Error('prereg changed');
const candidates={incumbent:W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2',repeat:P+'/trimmed/repeat6101-ep2',natural:P+'/trimmed/natural6101-ep2'};
const manifest=d=>Object.fromEntries(fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile()).sort().map(f=>[f,sha(d+'/'+f)]));
for(const[id,d]of Object.entries(candidates)){const expected=id==='incumbent'?dec.incumbentFiles:dec.arms.find(x=>x.id===id+'6101-ep2')?.files;if(!expected||JSON.stringify(manifest(d))!==JSON.stringify(expected))throw Error('package changed '+id)}
fs.writeFileSync('human-held-opened.flag',JSON.stringify({decisionSHA256:sha(P+'/result-aggregate.json'),heldSHA256:frozen.heldSHA256,openedAt:new Date().toISOString()}),{flag:'wx'});
const f=W+'/payank-t159-wisesight-human-reserve/held-scoring-private.jsonl',b=fs.readFileSync(f);
if(crypto.createHash('sha256').update(b).digest('hex')!==frozen.heldSHA256)throw Error('held changed');
const rows=b.toString().trimEnd().split('\n').map(JSON.parse);
if(rows.length!==frozen.keptRows||rows.some(r=>r.partition!=='held'||r.tokens.join('')!==r.text))throw Error('held invariant');
function spans(ts){let p=0,S=new Set;for(const t of ts){for(const m of t.matchAll(/\S+/gu))S.add((p+m.index)+':'+(p+m.index+m[0].length));p+=t.length}return S}
function cuts(ts,text){let p=0,S=new Set;for(const t of ts){p+=t.length;if(p>0&&p<text.length&&!/\s/u.test(text[p-1])&&!/\s/u.test(text[p]))S.add(p)}return S}
function cnt(a,b){return[[...a].filter(x=>b.has(x)).length,a.size,b.size]}
const {runs,legal}=await import(pathToFileURL(candidates.incumbent+'/base/syllable-features.mjs'));
let goldIllegalThai=0,goldNonEGC=0;for(const r of rows){const e=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(r.text)].map(x=>x.index));const gc=cuts(r.tokens,r.text);for(const p of gc)if(!e.has(p))goldNonEGC++;for(const q of runs(r.text))if(q.thai)for(let i=1;i<q.text.length;i++)if(gc.has(q.start+i)&&!legal(q.text,i))goldIllegalThai++}
const cts={};for(const[id,d]of Object.entries(candidates)){const{tokenize}=await import(pathToFileURL(d+'/node-loader.mjs'));cts[id]=rows.map(r=>{const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');return[cnt(spans(p),spans(r.tokens)),cnt(cuts(p,r.text),cuts(r.tokens,r.text))]})}
const f1=x=>2*x[0]/Math.max(1,x[1]+x[2]);
function score(id,idx){const w=[0,0,0],b=[0,0,0];for(const i of idx){const[a,c]=cts[id][i];for(let j=0;j<3;j++)w[j]+=a[j],b[j]+=c[j]}return{wordF1:f1(w),boundaryF1:f1(b)}}
const idx=rows.map((_,i)=>i),metrics=Object.fromEntries(Object.keys(candidates).map(id=>[id,score(id,idx)]));
let seed=1582027;function rng(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const s={repeat:[],incumbent:[]};for(let b=0;b<1000;b++){let ids=[];for(let j=0;j<rows.length;j++)ids.push(Math.floor(rng()*rows.length));const a=score('natural',ids).wordF1;for(const id of Object.keys(s))s[id].push(100*(a-score(id,ids).wordF1))}
const comparison=Object.fromEntries(Object.entries(s).map(([id,v])=>{v.sort((a,b)=>a-b);return[id,{deltaPP:100*(metrics.natural.wordF1-metrics[id].wordF1),bootstrap95PP:[v[25],v[974]]}]}));
const out={scope:'One preregistered seed 6101 candidate evaluated once on Wisesight-1000 external human-annotated rows after exact/near filtering. No tuning or reranking. Word F1 uses nonwhitespace token spans; paired row bootstrap 1000 (template-family independence not proven). Does not establish independence from all historical/third-party models. No training or public raw.',rows:rows.length,goldIllegalThai,goldNonEGC,metrics,comparison};fs.writeFileSync('human-held-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));
