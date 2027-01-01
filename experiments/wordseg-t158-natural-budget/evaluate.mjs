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


const expected=['base6101-ep2','base7103-ep2','natural6101-ep2','natural7103-ep2','repeat6101-ep2','repeat7103-ep2'].sort();const actual=fs.readdirSync(P+'/trimmed').sort();if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('extra/missing arms');const arms=[];
for(const id of expected){
 const d=P+'/trimmed/'+id,raw=P+'/final/'+id,{tokenize}=await import(pathToFileURL(d+'/node-loader.mjs'));
 const {createModel}=await import(pathToFileURL(raw+'/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(raw+'/result.json')),w=fs.readFileSync(raw+'/weights.bin'),baseline=createModel(cfg,w).tokenize;if(cfg.threshold!==-.3||JSON.parse(fs.readFileSync(d+'/result.json')).threshold!==-.3)throw Error('fixed threshold');
 let checked=0;for(const rs of Object.values(data))for(const r of rs){const a=tokenize(r.text),b=baseline(r.text);if(JSON.stringify(a)!==JSON.stringify(b))throw Error('packed parity');checked++}
 arms.push({id,...evaluate(tokenize,true),trimmedBytes:size(d),fixedThreshold:cfg.threshold,parityRows:checked,files:manifest(d)});
}

const pairs=[6101,7103].map(seed=>{const a=arms.find(r=>r.id==='base'+seed+'-ep2'),b=arms.find(r=>r.id==='repeat'+seed+'-ep2'),c=arms.find(r=>r.id==='natural'+seed+'-ep2');return{seed,base:a.objective,repeat:b.objective,natural:c.objective,computeDeltaPP:100*(b.objective-a.objective),dataDeltaPP:100*(c.objective-b.objective),baseBytes:a.trimmedBytes,repeatBytes:b.trimmedBytes,naturalBytes:c.trimmedBytes}});
const mean=pairs.reduce((s,r)=>s+r.dataDeltaPP,0)/pairs.length,eligible=pairs.every(r=>r.dataDeltaPP>0&&r.naturalBytes<=60219)&&mean>=.20;
const z={preregisterSHA256:crypto.createHash('sha256').update(fs.readFileSync(P+'/preregister.json')).digest('hex'),incumbentFiles:manifest(W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2'),scope:'Fixed matched extra-update and label-stratum control historical fit only. No official/held/reserve opened.',arms,pairs,meanDataDeltaPP:mean,eligible,heldCandidate:eligible?'natural6101-ep2':null};fs.writeFileSync(P+'/result-aggregate.json',JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify({pairs,meanDataDeltaPP:mean,eligible}));
