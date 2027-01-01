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


const baseDir=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2';
const {tokenize:baseTokenize}=await import(pathToFileURL(baseDir+'/node-loader.mjs')),base={...evaluate(baseTokenize,true),bytes:size(baseDir)};
const {unpackWeights}=await import(pathToFileURL(baseDir+'/unpack.mjs')),raw=unpackWeights(fs.readFileSync(baseDir+'/weights.rans')),codes=new Uint8Array(raw.buffer,raw.byteOffset+4,raw.length-4),levels=new Int8Array(raw.buffer,raw.byteOffset,4),cfg=JSON.parse(fs.readFileSync(baseDir+'/result.json'));
const {runs}=await import(pathToFileURL(baseDir+'/base/syllable-features.mjs')),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs'),cal=JSON.parse(fs.readFileSync(P+'/calibration-aggregate.json')),groups=JSON.parse(fs.readFileSync(P+'/preregister.json')).groups;
function residual(kind,x){if(kind==='zero')return 0;const c=cal.models[kind];if(kind==='linear')return .8*Math.tanh(x.reduce((s,v,i)=>s+v*c.w.codes[i]*c.w.scale,c.b[0]));let z=c.b2[0];for(let j=0;j<8;j++){let h=c.b1[j];for(let i=0;i<7;i++)h+=x[i]*c.w1.codes[i][j]*c.w1.scale;z+=Math.max(h,0)*c.w2.codes[j]*c.w2.scale}return .8*Math.tanh(z)}
const arms=[],fn={base:baseTokenize};
for(const kind of ['zero',...Object.keys(cal.models)]){
 const d=P+'/packages/'+kind,{tokenize}=await import(pathToFileURL(d+'/node-loader.mjs')),{createModel}=await import(pathToFileURL(d+'/base/runtime.mjs'));fn[kind]=tokenize;
 const model=createModel(cfg,raw);let maxErr=0,n=0,flips=0,gate=0,rows=0;
 for(const rs of Object.values(data))for(const r of rs){const a=tokenize(r.text),b=baseTokenize(r.text);if(kind==='zero'&&JSON.stringify(a)!==JSON.stringify(b))throw Error('zero parity');rows++;
 for(const q of runs(r.text)){if(!q.thai)continue;const z=model.boundary(q.text);for(const{t,f}of features(q.text)){const v=f.slice(0,31).map(x=>{const i=x&((1<<18)-1);return levels[(codes[i>>2]>>((i&3)<<1))&3]});let ref=v.reduce((a,b)=>a+b,0)*cfg.scale+cfg.bias;
 const before=ref; if(Math.abs(ref-cfg.threshold)<=1.2){gate++;const x=groups.map(g=>g.reduce((a,i)=>a+v[i],0)*cfg.scale/Math.sqrt(g.length));ref+=residual(kind,x)}
 maxErr=Math.max(maxErr,Math.abs(Math.fround(ref)-z[t]));n++;flips+=((before>cfg.threshold)!==(ref>cfg.threshold));}}
 }
 if(maxErr>1e-6)throw Error('reference parity '+kind+' '+maxErr);const x=evaluate(tokenize,true);arms.push({kind,...x,bytes:size(d),deltaPP:100*(x.objective-base.objective),rows,finiteScores:n,maxErr,gated:gate,decisionFlips:flips});
}
const benchRows=Object.values(data).flat().slice(0,100).map(r=>r.text),times={};for(let j=0;j<7;j++)for(const k of ['base','zero',...Object.keys(cal.models)]){for(let i=0;i<2;i++)for(const t of benchRows)fn[k](t);const c=process.cpuUsage(),a=performance.now();for(const t of benchRows)fn[k](t);const u=process.cpuUsage(c);(times[k]??=[]).push({cpuMs:(u.user+u.system)/1000,wallMs:performance.now()-a})}
const speed=Object.fromEntries(Object.entries(times).map(([k,v])=>[k,{cpuMedian:v.map(r=>r.cpuMs).sort((a,b)=>a-b)[3],wallMedian:v.map(r=>r.wallMs).sort((a,b)=>a-b)[3]}]));
const out={scope:'Frozen sparse base plus matched old/new train-only 7-group nonlinear calibration; historical pre-T143 fit only, no held/official, no promotion.',base,arms,speed};fs.writeFileSync(P+'/result-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({base:base.objective,arms:arms.map(r=>({kind:r.kind,fit:r.objective,deltaPP:r.deltaPP,bytes:r.bytes,gate:r.gated,n:r.finiteScores,flips:r.decisionFlips,maxErr:r.maxErr})),speed}));
