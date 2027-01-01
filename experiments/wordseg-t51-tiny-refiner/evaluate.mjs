import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const root=process.env.PAYANK_WORKDIR||process.cwd(),here=path.dirname(new URL(import.meta.url).pathname),mode=process.argv[2],src=process.env.T48_PACKAGE;
const rows=fs.readFileSync(root+'/t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===(mode==='fit'?0:1));if(rows.length!==(mode==='fit'?165:174))throw Error('split');
const spans=a=>{let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s},gold=rows.map(r=>spans(r.tokens));
function evalModel(t){const counts={},sum=[0,0,0];let exact=0;for(let i=0;i<rows.length;i++){const r=rows[i],pred=t(r.text);if(pred.join('')!==r.text)throw Error('lossless');const p=spans(pred),g=gold[i],n=[...p].filter(x=>g.has(x)).length,c=counts[r.source]??=[0,0,0];c[0]+=n;c[1]+=p.size;c[2]+=g.size;sum[0]+=n;sum[1]+=p.size;sum[2]+=g.size;exact+=+(n===p.size&&n===g.size)}const vs=Object.values(counts),macro=vs.reduce((a,c)=>a+2*c[0]/(c[1]+c[2]),0)/vs.length,micro=2*sum[0]/(sum[1]+sum[2]);return {macro,micro,objective:(macro+micro)/2,exact,rows:rows.length}}
const {tokenize:base}=await import(src+'/node-loader.mjs');const result={baseline:evalModel(base),arms:[],scope:'Matched frozen T48 base, tiny score-neighborhood residual; train-only aux length discarded; independent fit threshold/gate/lambda selection, held post-freeze.'};
for(const id of fs.readdirSync(here+'/packages').sort()){const d=here+'/packages/'+id,cfg=JSON.parse(fs.readFileSync(d+'/result.json')),bw=fs.readFileSync(d+'/weights.bin'),res=fs.readFileSync(d+'/ref.bin'),{createModel}=await import(pathToFileURL(d+'/runtime.mjs')),m=createModel(cfg,bw,res);
 let best=null;const combos=mode==='fit'?[0,.25,.5,1].flatMap(l=>l===0?[[l,3]]:[1.5,3,8].map(g=>[l,g])):[[cfg.refLambda,cfg.gate]];
 for(const [lambda,gate]of combos){cfg.refLambda=lambda;cfg.gate=gate;const v=evalModel(m.tokenize);if(!best||v.objective>best.objective+1e-12||Math.abs(v.objective-best.objective)<1e-12&&lambda<best.lambda)best={lambda,gate,...v}}
 cfg.refLambda=best.lambda;cfg.gate=best.gate;if(mode==='fit')fs.writeFileSync(d+'/result.json',JSON.stringify(cfg)+'\n');
 const rec={id,hidden:cfg.hidden,aux:cfg.aux,epoch:cfg.epoch,...best,rawBytes:0,files:{}};
 for(const f of fs.readdirSync(d,{recursive:true})){const p=d+'/'+f;if(fs.statSync(p).isFile()){const b=fs.readFileSync(p);rec.rawBytes+=b.length;rec.files[f]=crypto.createHash('sha256').update(b).digest('hex')}}
 console.log(id,rec.lambda,rec.gate,rec.objective,rec.rawBytes);result.arms.push(rec);
}
if(mode==='fit'){result.selected=result.arms.sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id;result.auxComparison={};for(let aux of [0,1])result.auxComparison[aux]=result.arms.filter(a=>a.aux===aux).sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id}
fs.writeFileSync(here+'/'+(mode==='fit'?'frozen-fit.json':'held-aggregate.json'),JSON.stringify(result,null,2)+'\n');console.log('baseline',result.baseline,'selected',result.selected)
