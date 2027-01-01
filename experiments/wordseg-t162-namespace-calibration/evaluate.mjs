import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||'./payank-workdir';

async function fitRows(file,fn){const out=[];for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const r=JSON.parse(l);if(fn(r))out.push({text:r.text,tokens:r.tokens,source:r.source,domain:r.domain,category:r.category})}return out}
const data={old:await fitRows(R+'/t18-repair-data/dev.jsonl',r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0)};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage'],['T109','payank-t109-name-context']])data[k]=await fitRows(W+'/'+d+'/dataset-final-private.jsonl',r=>r.partition==='fit');
function spans(a){let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s}
function cuts(a){let i=0,s=new Set;for(const v of a){i+=v.length;if(i>0)s.add(i)}s.delete(i);return s}
function stat(){return{tp:0,pred:0,gold:0,rows:0,exact:0,falseCut:0,missingCut:0}}
function add(a,b,p,g,c){const n=[...a].filter(k=>b.has(k)).length;c.tp+=n;c.pred+=a.size;c.gold+=b.size;c.rows++;c.exact+=+(n===a.size&&n===b.size);c.falseCut+=[...p].filter(k=>!g.has(k)).length;c.missingCut+=[...g].filter(k=>!p.has(k)).length}
const f1=c=>2*c.tp/Math.max(1,c.pred+c.gold);
function score(rows,tokenize,detail){const total=stat(),by={},category={};for(const r of rows){const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');const a=spans(p),b=spans(r.tokens),pc=cuts(p),gc=cuts(r.tokens),key=r.source||r.domain||'unknown';for(const c of [total,by[key]??=stat(),...(!detail?[]:[category[r.category||r.domain||key]??=stat()])])add(a,b,pc,gc,c)}
const micro=f1(total),macro=Object.values(by).reduce((s,c)=>s+f1(c),0)/Object.keys(by).length;return{...total,micro,macro,objective:(macro+micro)/2,...(detail?{bySource:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,{...v,f1:f1(v)}])),byCategory:Object.fromEntries(Object.entries(category).map(([k,v])=>[k,{...v,f1:f1(v)}]))}:{})}}
function evaluate(tokenize,detail=false){const scores={};for(const[k,a]of Object.entries(data))scores[k]=score(a,tokenize,detail);const fresh=Object.keys(scores).filter(k=>k!=='old').reduce((s,k)=>s+scores[k].objective,0)/11;return{scores,fresh,objective:(scores.old.objective+fresh)/2}}
const files=d=>fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile());
const size=d=>files(d).reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0);
const manifest=d=>Object.fromEntries(files(d).sort().map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+f)).digest('hex')]));


const basePath=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2';
async function load(d){const cfg=JSON.parse(fs.readFileSync(d+'/result.json'));const {createModel}=await import(pathToFileURL(d+'/runtime.mjs'));const {unpackWeights}=await import(pathToFileURL(d+'/unpack.mjs'));const w=unpackWeights(fs.readFileSync(d+'/weights.rans'));return {model:createModel(cfg,w),cfg,w}}
const base=await load(basePath),cand=await load(P+'/candidate');
const {createModel:refCreate}=await import(pathToFileURL(P+'/reference/base/runtime.mjs'));
const ref=refCreate(cand.cfg,cand.w);
const {createModel:calCreate}=await import(pathToFileURL(P+'/candidate/runtime.mjs'));
const unity=calCreate({...cand.cfg,factorsQ6:Array(31).fill(64)},cand.w);
if(!Buffer.from(base.w).equals(Buffer.from(cand.w)))throw Error('frozen weight mismatch');
const {runs}=await import(pathToFileURL(P+'/candidate/base/syllable-features.mjs'));
let parityRows=0,parityPositions=0;for(const rows of Object.values(data)){for(const r of rows){const a=cand.model.tokenize(r.text);if(a.join('')!==r.text)throw Error('candidate lossless');for(const q of runs(r.text)){if(!q.thai)continue;const x=cand.model.boundary(q.text),y=ref.boundary(q.text),u=unity.boundary(q.text),v=base.model.boundary(q.text);if(x.length!==y.length)throw Error('len'); for(let i=0;i<x.length;i++){if(!Object.is(x[i],y[i]))throw Error('direct table parity');if(!Object.is(u[i],v[i]))throw Error('unity baseline parity');parityPositions+=Number.isFinite(x[i]);}}parityRows++;}}
const b=evaluate(base.model.tokenize,true),c=evaluate(cand.model.tokenize,true);
const rows=Object.values(data).flat().slice(0,100).map(r=>r.text);
for(let j=0;j<5;j++)for(const m of [base,cand])for(const r of rows)m.model.tokenize(r);
let timing={base:[],candidate:[]};for(let j=0;j<11;j++){for(const [name,m]of(j%2?[['candidate',cand],['base',base]]:[['base',base],['candidate',cand]])){const t=performance.now();for(const r of rows)m.model.tokenize(r);timing[name].push(performance.now()-t);}}
const median=a=>[...a].sort((a,b)=>a-b)[a.length>>1];
fs.writeFileSync(P+'/fit-comparison-aggregate.json',JSON.stringify({scope:'Frozen previous historical fit only, no changes after evaluation',base:b,candidate:c,deltaPp:(c.objective-b.objective)*100,baseBytes:size(basePath),candidateBytes:size(P+'/candidate'),parityRows,parityPositions,unityBaselineParity:true,frozenWeightsExact:true,timing:{...timing,baseMedian:median(timing.base),candidateMedian:median(timing.candidate),rows:rows.length,node:process.version}},null,2)+'\n');
console.log(JSON.stringify({base:b.objective,candidate:c.objective,deltaPp:100*(c.objective-b.objective),parityRows,parityPositions,baseMedian:median(timing.base),candidateMedian:median(timing.candidate)}));
