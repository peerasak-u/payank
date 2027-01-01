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


const {unpackWeights:unpack16}=await import(pathToFileURL(P+'/unpack16.mjs')),{unpackWeights:unpack8}=await import(pathToFileURL(W+'/payank-t176-eight-level-qat/unpack8.mjs'));
const arms=[];for(const id of fs.readdirSync(P+'/packages').sort()){
 for(const kind of ['3bit','4bit']){
 const old=kind==='3bit'&&id.startsWith('p06'),d=kind==='4bit'?P+'/packages/'+id:old?W+'/payank-t176-eight-level-qat/packages/'+id:P+'/packages8/'+id;
 const {tokenize}=await import(pathToFileURL(d+'/node-loader.mjs')),r=fs.readFileSync(kind==='4bit'?P+'/'+id+'.bin':old?W+'/payank-t176-eight-level-qat/'+id+'.bin':P+'/control8-'+id+'.bin'),w=fs.readFileSync(d+'/weights.rans'),n=kind==='4bit'?16:8;
 const lev=new Int8Array(r.buffer,r.byteOffset,n),a=(kind==='4bit'?unpack16:unpack8)(w);for(let i=0;i<a.length;i++)if(a[i]!==lev[r[n+i]])throw Error('exact decode');
 const plain=kind==='4bit'?P+'/plain/'+id:old?W+'/payank-t176-eight-level-qat/plain/'+id:P+'/plain8/'+id,{tokenize:ref}=await import(pathToFileURL(plain+'/node-loader.mjs'));let k=0;for(const rows of Object.values(data))for(const x of rows){if(JSON.stringify(tokenize(x.text))!==JSON.stringify(ref(x.text)))throw Error('compressed parity');k++}if(k!==785)throw Error('fit coverage');
 arms.push({id,kind,...evaluate(tokenize,true),bytes:size(d),fitsCap:size(d)<=60219,files:manifest(d)});
 }}
const pairs=arms.filter(a=>a.kind==='4bit').map(b=>{const a=arms.find(x=>x.kind==='3bit'&&x.id===b.id);return{id:b.id,three:a.objective,four:b.objective,deltaPP:100*(b.objective-a.objective),threeBytes:a.bytes,fourBytes:b.bytes,fourFits:b.fitsCap}});
const out={scope:'Matched 3bit/4bit same data/seed/penalty/epoch, fixed threshold; exact decoded weight and packed token parity, all historical fit only. No held/official. No promotion.',arms,pairs};fs.writeFileSync(P+'/result-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(pairs));
