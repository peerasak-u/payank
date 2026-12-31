import fs from'node:fs';import crypto from'node:crypto';
import{createModel}from'./runtime.mjs';import{createModel as referenceFull}from'../t14-ablation/runtime.mjs';
import{createModel as fixedRaw}from'../t14-ablation/raw-runtime.mjs';
import{runs}from'./raw-legal.mjs';import{other,post}from'./rules.mjs';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8')),read=f=>fs.readFileSync(f);
const rows=fs.readFileSync('../../t11-expanded-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const split=r=>parseInt(crypto.createHash('sha256').update(r.text).digest('hex').slice(0,2),16)%2;
if(rows.length!==339||rows.filter(r=>split(r)===0).length!==165)throw Error('canonical split');
const spans=ts=>{let p=0,s=[];for(const t of ts){let q=p;p+=t.length;if(t.trim())s.push(q+':'+p)}return s};
const weights=read('weights.bin'),meta=json('model.json'),model=createModel(meta,weights);
const fullRef=referenceFull(meta,weights);
const BASE={fit:{macro:.849840475581202,micro:.8457502623294858,exact:79},held:{macro:.8696341650302026,micro:.8528708133971292,exact:83}},RAWBASE={fit:{macro:.8427958726134487,micro:.8377253814147018,exact:71},held:{macro:.8558363166403793,micro:.8389955686853766,exact:75}};
function prepare(fold,check=false){
 let compared=0;
 const rec=rows.filter(r=>split(r)===fold).map(r=>({...r,gold:new Set(spans(r.tokens)),parts:runs(r.text).map(q=>{
  if(!q.thai)return other(q.text,{name:'mixed'});
  let raw=model.rawBoundary(q.text),full=model.fullBoundary(q.text,raw);
  if(check){const z=fullRef.boundary(q.text);for(let i=0;i<z.length;i++){if(z[i]!==full[i])throw Error('shared full score mismatch');compared++}}
  return {text:q.text,raw,full}
 })}));if(check)console.log('exact same-table full score parity fit char positions',compared);return rec
}
function calc(records,rawTh,fullTh,band,mode){
 const src={};let G=0,P=0,T=0,exact=0,runs=0,fullRuns=0,chars=0,fullChars=0;
 for(const r of records){
  let got=[];
  for(const q of r.parts){
   if(Array.isArray(q)){got.push(...q);continue}
   runs++;chars+=q.text.length;
   let full=mode==='full'||(mode==='conditional'&&(band===null||q.raw.some((z,i)=>i>0&&Number.isFinite(z)&&Math.abs(z-rawTh)<=band)));
   if(full){fullRuns++;fullChars+=q.text.length}
   const z=full?q.full:q.raw,th=full?fullTh:rawTh;let a=0;for(let i=1;i<z.length;i++)if(z[i]>th){got.push(q.text.slice(a,i));a=i}got.push(q.text.slice(a));
  }
  got=post(got,{name:'mixed',abbr:true});if(got.join('')!==r.text)throw Error('lossless');
  const p=spans(got),n=p.filter(x=>r.gold.has(x)).length;const s=src[r.source]??=[0,0,0];s[0]+=r.gold.size;s[1]+=p.length;s[2]+=n;G+=r.gold.size;P+=p.length;T+=n;if(n===p.length&&n===r.gold.size)exact++
 }
 const by=Object.fromEntries(Object.entries(src).map(([k,[g,p,t]])=>[k,2*t/(g+p)]));
 return {macro:Object.values(by).reduce((a,b)=>a+b,0)/Object.keys(by).length,micro:2*T/(G+P),n:records.length,exact,by,fullRuns,runs,fullChars,chars,skipRunFraction:(runs-fullRuns)/runs,skipCharFraction:(chars-fullChars)/chars}
}
const qualifies=(x,ref)=>x.macro>=ref.macro-.002&&x.micro>=ref.micro-.002;
if(process.argv.includes('--report')){
 const cfg=json('result.json'),fit=json('calibration.json');const held=prepare(1);
 const heldMetrics={raw:calc(held,cfg.rawThreshold,cfg.fullThreshold,0,'raw'),full:calc(held,cfg.rawThreshold,cfg.fullThreshold,null,'full'),conditional:calc(held,cfg.rawThreshold,cfg.fullThreshold,cfg.band,'conditional')};
 const c=createModel(cfg,weights),controlFull=referenceFull(json('../t14-ablation/full-deploy/result.json'),read('../t14-ablation/full-deploy/weights.bin')),controlRaw=fixedRaw(json('../t14-ablation/raw-deploy/result.json'),read('../t14-ablation/raw-deploy/weights.bin'));
 const rr=fs.readFileSync('../../s3/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
 const sample=Array.from({length:100},(_,i)=>rr[Math.floor(i*rr.length/100)].text);
 const funcs={conditional:s=>c.tokenize(s),fixedFull:s=>controlFull.tokenize(s),fixedRaw:s=>controlRaw.tokenize(s)};
 const keys=Object.keys(funcs),ms=Object.fromEntries(keys.map(k=>[k,[]]));for(let j=0;j<3;j++)for(const k of keys)sample.forEach(funcs[k]);
 for(let j=0;j<9;j++)for(const k of [...keys.slice(j%3),...keys.slice(0,j%3)]){const t=performance.now();sample.forEach(funcs[k]);ms[k].push(performance.now()-t)}
 const times=Object.fromEntries(keys.map(k=>[k,ms[k].sort((a,b)=>a-b)[4]])),speedup=times.fixedFull/times.conditional;
 const stats={runs:0,chars:0,fullRuns:0,fullChars:0};for(const s of sample){const t=c.tokenize(s,'conditional',stats);if(t.join('')!==s)throw Error('sample lossless')}
 const advance=cfg.fitQualified&&speedup>=1.5&&qualifies(heldMetrics.conditional,BASE.held);
 console.log(JSON.stringify({advance,decision:advance?'qualifies':'reject conditional',config:cfg,fit,held:heldMetrics,fixedFull:BASE,fixedRaw:RAWBASE,latencyMs:times,speedup,latencySampleGate:{...stats,skipRunFraction:(stats.runs-stats.fullRuns)/stats.runs,skipCharFraction:(stats.chars-stats.fullChars)/stats.chars},chars100:sample.join('').length},null,2));process.exit(0)
}
const fit=prepare(0,true),grid=Array.from({length:17},(_,i)=>(i-8)*.25);
function best(mode){return grid.map(th=>({th,...calc(fit,th,th,null,mode)})).sort((a,b)=>b.macro-a.macro||b.micro-a.micro)[0]}
const raw=best('raw'),full=best('full'),bands=[0,.05,.1,.2,.3,.5,.75,1,1.5,2,3,4,null];
const bandGrid=bands.map(band=>({band,...calc(fit,raw.th,full.th,band,'conditional')}));
const chosen=bandGrid.find(x=>qualifies(x,BASE.fit));
const cfg={...meta,rawThreshold:raw.th,fullThreshold:full.th,band:chosen?chosen.band:null,fitQualified:!!chosen};
fs.writeFileSync('result.json',JSON.stringify(cfg,null,2));fs.writeFileSync('calibration.json',JSON.stringify({raw,full,bandGrid,chosen:chosen??null},null,2));
console.log(JSON.stringify({raw,full,chosen:chosen??null,bandGrid:bandGrid.map(x=>({band:x.band,macro:x.macro,micro:x.micro,skipCharFraction:x.skipCharFraction}))},null,2));
