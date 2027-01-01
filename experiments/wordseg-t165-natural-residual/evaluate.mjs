import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||'./payank-workdir';

async function fitRows(file,fn){const out=[];for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const m=l.match(/\"partition\"\s*:\s*\"([^\"]+)\"/)||l.match(/\"textSha256\"\s*:\s*\"([^\"]+)\"/);if(!m)throw Error('missing partition/hash');if(file.endsWith('/dev.jsonl')?(parseInt(l.match(/\"textSha256\"\s*:\s*\"([^\"]+)\"/)[1].slice(0,2),16)&1)!==0:m[1]!=='fit')continue;const r=JSON.parse(l);if(fn(r))out.push({text:r.text,tokens:r.tokens,source:r.source,domain:r.domain,category:r.category})}return out}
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




const baseDir=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2';
const {tokenize:base,createModel:baseCreate}=await import(pathToFileURL(baseDir+'/runtime.mjs'));
const {createModel:refCreate}=await import('./reference-runtime.mjs');
const {runs}=await import('./packages/repeat-6161/base/syllable-features.mjs');
const {unpackWeights}=await import('./packages/repeat-6161/unpack.mjs');
const cfg=JSON.parse(fs.readFileSync(baseDir+'/result.json')),w=unpackWeights(fs.readFileSync(baseDir+'/weights.rans')),bmodel=baseCreate(cfg,w);
const control={bytes:size(baseDir),...evaluate(base,true),weightTableBytes:65541};
const arms=[],fns=[['base',base]];
for(const seed of [6161,7163])for(const kind of ['repeat','natural']){
 const id=kind+'-'+seed,d=P+'/packages/'+id,{tokenize:res,createModel:resCreate}=await import(pathToFileURL(d+'/runtime.mjs'));
 const cfg=JSON.parse(fs.readFileSync(d+'/result.json')),weights=unpackWeights(fs.readFileSync(d+'/weights.rans')),residual=fs.readFileSync(d+'/residual.bin');
 const rmodel=resCreate(cfg,weights,residual),ref=refCreate(cfg,weights,residual),zero=Buffer.from(residual);for(let j=3;j<zero.length;j+=4)zero[j]=0;
 const zmodel=resCreate(cfg,weights,zero);let checked=0,runchk=0,changed=0,positions=0;
 for(const rows of Object.values(data))for(const{text}of rows){
  const a=res(text),b=base(text);if(a.join('')!==text||b.join('')!==text)throw Error('roundtrip');changed+=+(JSON.stringify(a)!==JSON.stringify(b));
  if(JSON.stringify(a)!==JSON.stringify(rmodel.tokenize(text))||JSON.stringify(b)!==JSON.stringify(zmodel.tokenize(text)))throw Error('package parity');
  for(const q of runs(text)){if(!q.thai)continue;const a=rmodel.boundary(q.text),b=ref.boundary(q.text),c=bmodel.boundary(q.text),d=zmodel.boundary(q.text);
    for(let j=0;j<a.length;j++){if(a[j]!==b[j]||c[j]!==d[j])throw Error('score parity');positions++}
    runchk++}checked++
 }
 const arm={id,seed,kind,bytes:size(d),...evaluate(res,true),weightTableBytes:262144,manifest:manifest(d),parity:{checked,runchk,positions,changed,zeroResidualExact:true,referenceScoreExact:true}};
 if(arm.bytes>60219)throw Error('size cap');arms.push(arm);fns.push([id,res]);
}
const sample=data.old.slice(0,100).map(r=>r.text);
for(let k=0;k<4;k++)for(const [,f]of fns)for(const s of sample)f(s);
const speed=Object.fromEntries(fns.map(([name])=>[name,[]]));
for(let k=0;k<10;k++)for(const [name,f]of [...fns.slice(k%5),...fns.slice(0,k%5)]){const a=process.cpuUsage(),t=performance.now();for(const s of sample)f(s);const c=process.cpuUsage(a);speed[name].push({wallMs:performance.now()-t,cpuMs:(c.user+c.system)/1000})}
const med=(arr,key)=>{const a=arr.map(x=>x[key]).sort((a,b)=>a-b);return(a[4]+a[5])/2};
for(const name of Object.keys(speed))speed[name]={runs:speed[name],wallMedianMs:med(speed[name],'wallMs'),cpuMedianMs:med(speed[name],'cpuMs')};
const pairs=[6161,7163].map(seed=>{const repeat=arms.find(x=>x.id==='repeat-'+seed).objective,natural=arms.find(x=>x.id==='natural-'+seed).objective;return{seed,repeat,natural,deltaPP:100*(natural-repeat)}})
const z={scope:'T165 fixed matched incremental residual learning vs repeat, old-fit only, threshold -0.3; no tuning/held/official',control,arms,pairs,meanDeltaPP:pairs.reduce((a,b)=>a+b.deltaPP,0)/2,speed:{scope:'first 100 historical old-fit rows, five-arm rotating warm serial CPU',n:sample.length,chars:sample.join('').length,...speed}};
fs.writeFileSync(P+'/aggregate.json',JSON.stringify(z,null,2)+'\n');
console.log(JSON.stringify({control:control.objective,pairs,meanDeltaPP:z.meanDeltaPP,arms:arms.map(a=>({id:a.id,bytes:a.bytes,parity:a.parity,speed:speed[a.id].cpuMedianMs})),controlSpeed:speed.base.cpuMedianMs},null,2));
