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


const baseline=W+'/payank-t135-corrected-qat-distill/trimmed/distill-ep2';
const {tokenize:base}=await import(pathToFileURL(baseline+'/runtime.mjs'));
const b=evaluate(base,true);
const input=Object.values(data).flat().slice(0,100).map(r=>r.text);
const speed=(tokenize)=>{for(let i=0;i<5;i++)for(const t of input)tokenize(t);const all=[],calls=[];for(let i=0;i<15;i++){let t0=performance.now();for(const t of input){let s=performance.now();tokenize(t);calls.push(performance.now()-s)}all.push(performance.now()-t0)}all.sort((a,b)=>a-b);calls.sort((a,b)=>a-b);return{warmMedianMs100:all[7],p95ms:calls[Math.floor(calls.length*.95)],chars:input.reduce((s,t)=>s+t.length,0),rows:input.length}};
b.speed=speed(base);b.bytes=size(baseline);const arms=[];
for(const id of ['zero','unary-6101','unary-2718','pair-6101','pair-2718']){
 const d=P+'/packages/'+id;const {tokenize}=await import(pathToFileURL(d+'/runtime.mjs'));
 const a=evaluate(tokenize,true);a.id=id;a.bytes=size(d);a.speed=speed(tokenize);a.deltaPP=(a.objective-b.objective)*100;
 if(id==='zero'){let n=0;for(const r of Object.values(data).flat()){if(JSON.stringify(tokenize(r.text))!==JSON.stringify(base(r.text)))throw Error('zero parity failure');n++}a.exactZeroParityRows=n}
 arms.push(a);console.log(id,a.objective,a.deltaPP,a.bytes,a.speed)
}
fs.writeFileSync(P+'/fit-aggregate.json',JSON.stringify({scope:'pre-T143 frozen fit only, no tuning or held; exact frozen threshold, package speed on first 100 allowed fit rows',base:b,arms},null,2)+'\n');console.log('base',b.objective,b.bytes,b.speed);
