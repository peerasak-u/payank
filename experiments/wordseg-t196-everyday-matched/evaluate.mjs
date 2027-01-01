import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';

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



const {unpackWeights:unpack8}=await import(pathToFileURL(P+'/unpack8.mjs'));
const arms=[];for(const [base,ids] of [[P,fs.readdirSync(P+'/packages').sort()],[W+'/payank-t184-crossfit-distill',['control-6101-ep4','control-7103-ep4','crossfit-6101-ep4','crossfit-7103-ep4']]]){
 for(const id of ids){
 const d=base+'/packages/'+id,{tokenize}=await import(pathToFileURL(d+'/node-loader.mjs')),r=fs.readFileSync(base+'/'+id+'.bin'),w=fs.readFileSync(d+'/weights.rans');
 const lev=new Int8Array(r.buffer,r.byteOffset,8),a=unpack8(w);for(let i=0;i<a.length;i++)if(a[i]!==lev[r[8+i]])throw Error('3bit exact decode');
 const plain=base+'/plain/'+id,{tokenize:ref}=await import(pathToFileURL(plain+'/node-loader.mjs'));let n=0;for(const rows of Object.values(data))for(const x of rows){if(JSON.stringify(tokenize(x.text))!==JSON.stringify(ref(x.text)))throw Error('packed runtime parity');n++}if(n!==785)throw Error('fit parity coverage');
 arms.push({id,...evaluate(tokenize,true),bytes:size(d),fitsCap:size(d)<=60219,rawWeightSha256:crypto.createHash('sha256').update(r).digest('hex'),parityRows:n,files:manifest(d)});
 }}
 const archived=JSON.parse(fs.readFileSync(W+'/payank-t184-crossfit-distill/result-aggregate.json'));
 for(const arm of arms.filter(a=>a.id.startsWith('control-')||a.id.startsWith('crossfit-'))){const old=archived.arms.find(a=>a.id===arm.id);if(!old||old.bytes!==arm.bytes||old.objective!==arm.objective||JSON.stringify(old.files)!==JSON.stringify(arm.files))throw Error('T184 archived parity '+arm.id)}
 const pairs=[6101,7103].map(seed=>{const refs=Object.fromEntries(['control','crossfit','new','repeat'].map(k=>[k,arms.find(a=>a.id===k+'-'+seed+'-ep4')]));return{seed,arms:Object.fromEntries(Object.entries(refs).map(([k,a])=>[k,{objective:a.objective,bytes:a.bytes,fitsCap:a.fitsCap}])),newVsRepeatPP:100*(refs.new.objective-refs.repeat.objective),newVsCrossfitPP:100*(refs.new.objective-refs.crossfit.objective),repeatVsCrossfitPP:100*(refs.repeat.objective-refs.crossfit.objective)}});
 const out={scope:'Matched everyday service dialogue vs repeated positions, exact T184 OOF prefix. Historical fit only, no held/official, not independent validation. Exact archive bytes, weights and compressed JS parity 785 rows per arm. No promotion.',arms,pairs};fs.writeFileSync(P+'/result-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(pairs));
