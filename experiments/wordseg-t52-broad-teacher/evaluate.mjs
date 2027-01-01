import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const root=process.env.PAYANK_WORKDIR||process.cwd(),here=path.dirname(new URL(import.meta.url).pathname),pkg=here+'/packages',mode=process.argv[2];
const rows=fs.readFileSync(root+'/t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===(mode==='fit'?0:1));if(rows.length!==(mode==='fit'?165:174))throw Error('split');
const spans=a=>{let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s};
const gold=rows.map(r=>spans(r.tokens));
function evalModel(t){const counts={},sum=[0,0,0];let exact=0;for(let i=0;i<rows.length;i++){const r=rows[i],pred=t(r.text);if(pred.join('')!==r.text)throw Error('lossless');const p=spans(pred),g=gold[i],n=[...p].filter(x=>g.has(x)).length,c=counts[r.source]??=[0,0,0];c[0]+=n;c[1]+=p.size;c[2]+=g.size;sum[0]+=n;sum[1]+=p.size;sum[2]+=g.size;exact+=+(n===p.size&&n===g.size)}const vs=Object.values(counts);const macro=vs.reduce((a,c)=>a+2*c[0]/(c[1]+c[2]),0)/vs.length,micro=2*sum[0]/(sum[1]+sum[2]);return{macro,micro,objective:(macro+micro)/2,exact,rows:rows.length}}
const {tokenize:base}=await import(process.env.T48_PACKAGE+'/node-loader.mjs');
const bm=evalModel(base);console.log('T25',JSON.stringify(bm));
let result={baseline:bm,arms:[],scope:mode==='fit'?'No held or official data used for threshold selection; fixed candidate family, smallest fit within 0.5pp of T25 combined objective.':'Post-freeze audit; no tuning'};
let arms=fs.readdirSync(pkg).sort();if(mode==='held'){const f=JSON.parse(fs.readFileSync(here+'/frozen-fit.json'));arms=f.arms.map(a=>a.id)}
for(const id of arms){const d=pkg+'/'+id,cfg=JSON.parse(fs.readFileSync(d+'/result.json')),bw=fs.readFileSync(d+'/weights.bin'),{createModel}=await import(pathToFileURL(d+'/runtime.mjs'));
 const m=createModel(cfg,bw);let best=null;let vals=mode==='fit'&&id!=='b8-exact'?[-.5,-.25,0,.1,.2,.3,.4,.5,.6,.75,1,1.25,1.5]:[cfg.threshold];
 for(const threshold of vals){cfg.threshold=threshold;const v=evalModel(m.tokenize);if(!best||v.objective>best.objective+1e-12||Math.abs(v.objective-best.objective)<1e-12&&Math.abs(threshold-.3)<Math.abs(best.threshold-.3))best={threshold,...v}}
 cfg.threshold=best.threshold;if(mode==='fit')fs.writeFileSync(d+'/result.json',JSON.stringify(cfg,null,2)+'\n');
 const meta={bits:[cfg.tableBits,cfg.weightBits]};
 const rec={id,bits:meta.bits,method:cfg.method,rawBytes:fs.readdirSync(d,{recursive:true}).reduce((n,f)=>{const s=fs.statSync(d+'/'+f);return n+(s.isFile()?s.size:0)},0),...best};
 if(id==='b8-exact'){for(const r of rows)if(JSON.stringify(m.tokenize(r.text))!==JSON.stringify(base(r.text)))throw Error('exact mismatch')}
 console.log(JSON.stringify(rec));result.arms.push(rec);
}
if(mode==='fit'){
 const eligible=result.arms.filter(a=>a.objective>=bm.objective-.005&&a.macro>=bm.macro-.0075&&a.micro>=bm.micro-.0075);
 const sorted=eligible.sort((a,b)=>a.rawBytes-b.rawBytes);result.selected=sorted[0]?.id;result.fitBest=[...result.arms].sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id;result.comparison={};for(const bits of [2,3])for(const type of ['control','external']){let pool=result.arms.filter(a=>a.bits[1]===bits&&(a.method==='control')===(type==='control'));result.comparison[bits+'-'+type]=pool.sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id}
 // Freeze all arms before looking at held; retain fit-qualified tiers as distinct deployment tradeoffs.
 for(const a of result.arms){const d=pkg+'/'+a.id;a.files={};for(const f of fs.readdirSync(d,{recursive:true}).sort()){const p=d+'/'+f;if(fs.statSync(p).isFile())a.files[f]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')}}
}
fs.writeFileSync(here+'/'+(mode==='fit'?'frozen-fit.json':'held-aggregate.json'),JSON.stringify(result,null,2)+'\n');
console.log('SELECTED',result.selected||null);
