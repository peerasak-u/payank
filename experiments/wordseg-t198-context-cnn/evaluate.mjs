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


const compact=W+'/payank-t175-lossless-assets/packages/full-br',unpacked=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2';
const {tokenize:base}=await import(pathToFileURL(compact+'/runtime.mjs')),{unpackWeights}=await import(pathToFileURL(unpacked+'/unpack.mjs')),weights=unpackWeights(fs.readFileSync(compact+'/weights.rans')),cfg=JSON.parse(fs.readFileSync(compact+'/result.json'));
const p=JSON.parse(fs.readFileSync(P+'/package-aggregate.json')),models=[['base',base]],arms=[];
const checkRows=Object.values(data).flat(),fitRowsN=checkRows.length;
for(const id of Object.keys(p.arms)){
 const d=P+'/packages/'+id,{tokenize,createModel}=await import(pathToFileURL(d+'/runtime.mjs')),meta=JSON.parse(fs.readFileSync(d+'/cnn.json')),w=fs.readFileSync(d+'/cnn.bin'),z=createModel(cfg,weights,meta,w,true).tokenize,active=createModel(cfg,weights,meta,w,false).tokenize;let changes=0,flipped=0,zeroExact=0;
 for(const r of checkRows){const b=base(r.text),a=tokenize(r.text);if(a.join('')!==r.text||JSON.stringify(a)!==JSON.stringify(active(r.text))||JSON.stringify(b)!==JSON.stringify(z(r.text)))throw Error('parity');zeroExact++;changes+=+(JSON.stringify(a)!==JSON.stringify(b));const bc=cuts(b),ac=cuts(a);flipped+=[...bc].filter(x=>!ac.has(x)).length+[...ac].filter(x=>!bc.has(x)).length;}
 arms.push({id,bytes:p.arms[id].bytes,...evaluate(tokenize,true),parity:{zeroExact,fitRowsN,changedTexts:changes,flippedCuts:flipped}});
 models.push([id,tokenize]);
}
const control=evaluate(base,true),sample=JSON.parse(fs.readFileSync(R+'/sentences.json'));if(sample.length!==100)throw Error('speed sample');for(let i=0;i<4;i++)for(const [,fn]of models)for(const x of sample)fn(x);
const speed=Object.fromEntries(models.map(([id])=>[id,[]]));for(let i=0;i<9;i++)for(const[id,fn]of [...models.slice(i%models.length),...models.slice(0,i%models.length)]){let c=process.cpuUsage(),a=performance.now();for(const x of sample)fn(x);let u=process.cpuUsage(c);speed[id].push({cpuMs:(u.user+u.system)/1000,wallMs:performance.now()-a})}
const median=x=>x.slice().sort((a,b)=>a-b)[4];const summary=Object.fromEntries(Object.entries(speed).map(([id,v])=>[id,{cpuMs:median(v.map(x=>x.cpuMs)),wallMs:median(v.map(x=>x.wallMs))}]));
const out={scope:'Fixed train-only T198, historical pre-T143 fit diagnostic only; no held or official scoring. No selection.',fitRowsN,control,arms,speed:{summary,samples:speed,rows:sample.length,chars:sample.join('').length,sampleSHA256:crypto.createHash('sha256').update(fs.readFileSync(R+'/sentences.json')).digest('hex')}};fs.writeFileSync(P+'/fit-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({control:control.objective,arms:arms.map(x=>({id:x.id,bytes:x.bytes,objective:x.objective,deltaPP:100*(x.objective-control.objective),parity:x.parity})),speed:summary},null,2));
