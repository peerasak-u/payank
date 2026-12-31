import fs from'node:fs';import crypto from'node:crypto';import{createExpertModel}from'./runtime.mjs';import{createModel}from'./base/runtime.mjs';import{runs}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),lines=f=>read(f).toString().trim().split('\n').map(JSON.parse),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const baseCfg=json('base/result.json'),bw=read('base/weights.bin'),base=createModel(baseCfg,bw),meta=json('model.json'),ew=read('experts.bin'),rw=read('router.bin'),model=createExpertModel(meta,ew,rw,baseCfg,bw);
if(sha(bw)!=='7a10f79c9cefdc5ace1d56bd16e025c439b2d681198f03efbc58b5d3a48fac6f')throw Error('base pin');
const spans=ts=>{let p=0,s=[];for(const t of ts){let q=p;p+=t.length;if(t.trim())s.push(q+':'+p)}return new Set(s)};
const cuts=ts=>{let p=0,s=[];for(const t of ts){p+=t.length;s.push(p)}return s.slice(0,-1)};
function prepare(rows){return rows.map(r=>({...r,gold:spans(r.tokens),parts:runs(r.text).map(q=>q.thai?{text:q.text,...model.boundary(q.text)}:other(q.text,{name:'mixed'}))}))}
function calc(rows,lambda,th){const src={},tot={g:0,p:0,t:0,exact:0,n:0,extra:0,missing:0};
 for(const r of rows){let got=[];for(const q of r.parts){if(Array.isArray(q)){got.push(...q);continue}let a=0;for(let i=1;i<q.z.length;i++)if(q.z[i]+lambda*q.delta[i]>th){got.push(q.text.slice(a,i));a=i}got.push(q.text.slice(a))}
  if(/[.ฯ]/u.test(r.text))got=learnedPost(got);if(got.join('')!==r.text)throw Error('lossless');const p=spans(got),n=[...p].filter(x=>r.gold.has(x)).length,pc=new Set(cuts(got)),gc=new Set(cuts(r.tokens)),extra=[...pc].filter(x=>!gc.has(x)).length,missing=[...gc].filter(x=>!pc.has(x)).length;
  for(const s of [tot,src[r.source]??={g:0,p:0,t:0,exact:0,n:0,extra:0,missing:0}]){s.g+=r.gold.size;s.p+=p.size;s.t+=n;s.exact+=Number(n===p.size&&n===r.gold.size);s.n++;s.extra+=extra;s.missing+=missing}
 }
 const f=s=>2*s.t/(s.g+s.p),by=Object.fromEntries(Object.entries(src).map(([k,s])=>[k,f(s)]));return{macro:Object.values(by).reduce((a,b)=>a+b,0)/Object.keys(by).length,micro:f(tot),by,...tot}
}
const dev='../t11-expanded-data/dev.jsonl';if(sha(read(dev))!=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0')throw Error('dev pin');
const rows=lines(dev),split=r=>parseInt(sha(r.text).slice(0,2),16)%2;
const fit=prepare(rows.filter(r=>split(r)===0));if(fit.length!==165)throw Error('fit');
const prior=calc(fit,0,baseCfg.threshold),grid=[];
for(const lambda of [.25,.5,.75,1])for(const off of [-.5,-.25,0,.25,.5]){const threshold=baseCfg.threshold+off;grid.push({lambda,threshold,...calc(fit,lambda,threshold)})}
grid.sort((a,b)=>b.macro-a.macro||b.micro-a.micro);
const best=grid[0],qualified=best.macro>prior.macro&&best.micro>=prior.micro-.002;
const result={...meta,lambda:best.lambda,threshold:best.threshold,fitQualified:qualified};
fs.writeFileSync('result.json',JSON.stringify(result,null,2));fs.writeFileSync('fit-frozen.json',JSON.stringify({prior,selected:best,qualified,baseSHA256:sha(bw),expertsSHA256:sha(ew),routerSHA256:sha(rw),selection:'fits-only sorted macro then micro; require macro strictly improves and micro within .2pp; thresholds relative to base frozen threshold0, same offsets as T23'},null,2));
const held=prepare(rows.filter(r=>split(r)===1));if(held.length!==174)throw Error('held');
const h0=calc(held,0,baseCfg.threshold),h1=calc(held,result.lambda,result.threshold);
const residualOnly=prepare(lines('new-held-private.jsonl'));
const r0=calc(residualOnly,0,baseCfg.threshold),r1=calc(residualOnly,result.lambda,result.threshold);
const advance=qualified&&h1.macro>=h0.macro-.005&&h1.micro>=h0.micro-.005;
const report={fit:{prior,candidate:best},held:{prior:h0,candidate:h1},residualOnlyHoldout:{note:'16 T23 authored families omitted from residual training but T26 shared backbone has seen them; NOT independent whole-model holdout',prior:r0,candidate:r1},fitQualified:qualified,advance,criteria:'fit strictly improves macro and micro within .2pp, held veto if macro/micro severe regression >.5pp, no retuning; no official selection'};
fs.writeFileSync('expert-pilot-aggregate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
