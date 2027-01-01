import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const P=process.cwd(),W=path.dirname(P),F=JSON.parse(fs.readFileSync('mixed-freeze.json')),G=JSON.parse(fs.readFileSync(W+'/payank-t178-tdt-human-reserve/freeze-aggregate.json')),D=JSON.parse(fs.readFileSync('human-news-decision.json'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if(F.decisionSHA256!==sha('result-aggregate.json')||G.mapSHA256!==sha(W+'/payank-t178-tdt-human-reserve/raw-map-private.json'))throw Error('frozen changed');
if(fs.existsSync('human-news-opened.flag')||fs.existsSync('human-news-aggregate.json'))throw Error('already opened');
for(const [k,m]of Object.entries(F.models)){let d=W+'/'+m.dir;const files=fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile());if(files.length!==Object.keys(m.files).length||files.reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0)!==m.bytes||Object.entries(m.files).some(([f,h])=>sha(d+'/'+f)!==h))throw Error('model changed '+k)}
fs.writeFileSync('human-news-opened.flag',JSON.stringify({freeze:sha('mixed-freeze.json'),decision:sha('human-news-decision.json'),held:G.heldSHA256}),{flag:'wx'});
const p=W+'/payank-t178-tdt-human-reserve/held-private.jsonl';if(sha(p)!==G.heldSHA256)throw Error('held hash');const rows=fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);if(rows.length!==G.keptRows||rows.some(r=>r.partition!=='held'||r.tokens.join('')!==r.text))throw Error('held invariant');
function spans(ts){let p=0,S=new Set;for(const t of ts){for(const m of t.matchAll(/\S+/gu))S.add((p+m.index)+':'+(p+m.index+m[0].length));p+=t.length}return S}
function cuts(ts,text){let p=0,S=new Set;for(const t of ts){p+=t.length;if(p>0&&p<text.length&&!/\s/u.test(text[p-1])&&!/\s/u.test(text[p]))S.add(p)}return S}
const cnt=(a,b)=>[[...a].filter(x=>b.has(x)).length,a.size,b.size],cts={};
for(const[id,m]of Object.entries(F.models)){const{tokenize}=await import(pathToFileURL(W+'/'+m.dir+'/node-loader.mjs'));cts[id]=rows.map(r=>{const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');return[cnt(spans(p),spans(r.tokens)),cnt(cuts(p,r.text),cuts(r.tokens,r.text))]})}
const f1=x=>2*x[0]/Math.max(1,x[1]+x[2]);function score(id,idx){const a=[0,0,0],b=[0,0,0];for(const i of idx){const[x,y]=cts[id][i];for(let j=0;j<3;j++)a[j]+=x[j],b[j]+=y[j]}return{wordF1:f1(a),boundaryF1:f1(b)}}
const idx=rows.map((_,i)=>i),metrics=Object.fromEntries(Object.keys(F.models).map(id=>[id,score(id,idx)])),groups={};for(let i=0;i<rows.length;i++)(groups[rows[i].family]??=[]).push(i);
let seed=1782027;function rng(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const docs=Object.values(groups),samp={incumbent:[],matched2:[],oldDistill:[]};for(let b=0;b<2000;b++){let idx=[];for(let j=0;j<docs.length;j++)idx.push(...docs[Math.floor(rng()*docs.length)]);const a=score('candidate',idx).wordF1;for(const k of Object.keys(samp))samp[k].push(100*(a-score(k,idx).wordF1))}
const comparison=Object.fromEntries(Object.entries(samp).map(([k,a])=>{a.sort((x,y)=>x-y);return[k,{deltaPP:100*(metrics.candidate.wordF1-metrics[k].wordF1),bootstrap95PP:[a[50],a[1949]]}]}));
const out={scope:D.scope,rows:rows.length,docs:docs.length,metrics,comparison};fs.writeFileSync('human-news-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));
