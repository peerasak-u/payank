import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{pathToFileURL}from'node:url';
const P=process.cwd(),W=path.dirname(P),f=JSON.parse(fs.readFileSync('models-freeze.json')),g=JSON.parse(fs.readFileSync('freeze-aggregate.json'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
if(sha('raw-map-private.json')!==f.mapSHA256||sha('freeze-aggregate.json')!==f.selectionSHA256||sha('judges-sealed-private.txt')!==f.sourceSHA256)throw Error('frozen source changed');
const q=JSON.parse(fs.readFileSync('final-T186-reference-aggregate.json'));
if(q.frozenMapSHA256!==f.mapSHA256||q.overlapQueryRows!==0||q.T186FinalMapSHA256!==sha(W+'/payank-t186-new-natural/raw-map-private.json'))throw Error('T186 crosscheck not zero or mismatched');
const raw=Object.values(JSON.parse(fs.readFileSync('raw-map-private.json')));
if(raw.length!==500)throw Error('query count');
for(const[k,m]of Object.entries(f.models)){let d=W+'/'+m.dir;const files=fs.readdirSync(d,{recursive:true}).filter(p=>fs.statSync(d+'/'+p).isFile());if(files.length!==Object.keys(m.files).length||Object.entries(m.files).some(([p,h])=>sha(d+'/'+p)!==h)||files.reduce((a,p)=>a+fs.statSync(d+'/'+p).size,0)!==m.bytes)throw Error('model changed '+k)}
if(fs.existsSync('opened.flag')||fs.existsSync('result-aggregate.json'))throw Error('already opened');
fs.writeFileSync('opened.flag',JSON.stringify({freezeSHA256:sha('models-freeze.json'),rawMapSHA256:f.mapSHA256,sourceSHA256:f.sourceSHA256,crosscheckSHA256:sha('final-T186-reference-aggregate.json')}),{flag:'wx'});
const lines=fs.readFileSync('judges-sealed-private.txt','utf8').replace(/^\uFEFF/,'').split(/\r?\n/);
const rows=raw.map(r=>{const t=lines[r.sourceLine0].split('|').filter(Boolean);if(t.join('')!==r.text)throw Error('gold reconstruction');return {...r,t}});
function spans(ts){let j=0,s=new Set;for(let t of ts){for(const m of t.matchAll(/\S+/gu))s.add((j+m.index)+':'+(j+m.index+m[0].length));j+=t.length}return s}
function cuts(ts,raw){let i=0,s=new Set;for(let t of ts){i+=t.length;if(i<raw.length&&/\S/u.test(raw[i-1])&&/\S/u.test(raw[i]))s.add(i)}return s}
function counts(a,b){return [[...a].filter(x=>b.has(x)).length,a.size,b.size]}
const data={};for(const[k,m]of Object.entries(f.models)){let {tokenize}=await import(pathToFileURL(W+'/'+m.dir+'/node-loader.mjs'));data[k]=rows.map(r=>{const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('prediction reconstruction');const w=counts(spans(p),spans(r.t)),b=counts(cuts(p,r.text),cuts(r.t,r.text));return{w,b,exact:w[0]===w[1]&&w[0]===w[2]}})}
function metric(id,ix){let a=[0,0,0],b=[0,0,0],x=0;for(const i of ix){const q=data[id][i];for(let j=0;j<3;j++){a[j]+=q.w[j];b[j]+=q.b[j]}x+=q.exact}return{wordF1:2*a[0]/Math.max(1,a[1]+a[2]),boundaryF1:2*b[0]/Math.max(1,b[1]+b[2]),exactQuery:x/ix.length,rows:ix.length}}
const ids=rows.map((_,i)=>i),metrics=Object.fromEntries(Object.keys(data).map(k=>[k,metric(k,ids)]));
const contrasts={T131:[],T171:[],T176:[]};let seed=1872027;function rng(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
for(let j=0;j<1000;j++){const ix=ids.map(()=>Math.floor(rng()*ids.length));const a=metric('T184',ix).wordF1;for(const k of Object.keys(contrasts))contrasts[k].push(100*(a-metric(k,ix).wordF1))}
const comparison=Object.fromEntries(Object.entries(contrasts).map(([k,a])=>{a.sort((x,y)=>x-y);return[k,{deltaPP:100*(metrics.T184.wordF1-metrics[k].wordF1),bootstrap95PP:[a[25],a[974]]}]}));
const out={scope:f.scope,metrics,comparison,rows:rows.length};fs.writeFileSync('result-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));
