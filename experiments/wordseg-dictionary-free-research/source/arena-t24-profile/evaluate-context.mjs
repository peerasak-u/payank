import fs from'node:fs';
import{runs}from'./package/base/syllable-features.mjs';
import{other,post}from'./package/base/rules.mjs';
import{tokenize as orig}from'./package/node-loader.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=read('../t18-repair-data/dev.jsonl'),f=read('dev-profile.jsonl'),ps=JSON.parse(fs.readFileSync('context-work/predictions.json')),by=Array.from({length:rows.length},()=>[]);
f.forEach((x,i)=>by[x.row].push({t:x.t,score:x.score,i}));
function tokenize(idx,name,alpha,cap,abbr=true){const r=rows[idx],cuts=new Set;
 for(const x of by[idx]){
   const s=x.score;
   const z=name&&Math.abs(s)<=cap?(1-alpha)*s+alpha*ps[name][x.i]:s;
   if(z>0)cuts.add(x.t);
 }
 const ans=[];for(const run of runs(r.text)){if(!run.thai){ans.push(...other(run.text,{name:'mixed'}));continue}let p=run.start;
  for(let t=run.start+1;t<run.end;t++)if(cuts.has(t)){ans.push(r.text.slice(p,t));p=t}
  ans.push(r.text.slice(p,run.end));
 }return post(ans,{name:'mixed',abbr})
}
const spans=t=>{let i=0,o=new Set;for(const v of t){if(v.trim())o.add(i+':'+(i+v.length));i+=v.length}return o};
const gold=rows.map(r=>spans(r.tokens));
const fold=r=>parseInt(r.textSha256.slice(0,2),16)&1;
function evaluate(cfg,split){
 const bySource={},counts={n:0,exact:0,matched:0,predicted:0,gold:0},errors={extra:0,missing:0};
 rows.forEach((r,i)=>{
  if(fold(r)!==split)return;
  const x=tokenize(i,cfg.name,cfg.alpha,cfg.cap,cfg.abbr??true),p=spans(x),g=gold[i];
  if(x.join('')!==r.text)throw Error('round trip');
  if(!cfg.name&&cfg.abbr!==false&&JSON.stringify(x)!==JSON.stringify(orig(r.text)))throw Error('baseline parity');
  let c=0;for(const v of p)if(g.has(v))c++;
  const a=bySource[r.source]??=[0,0,0];a[0]+=c;a[1]+=p.size;a[2]+=g.size;
  counts.n++;counts.exact+=+(c===p.size&&c===g.size);counts.matched+=c;counts.predicted+=p.size;counts.gold+=g.size;
  const cuts=t=>{let p=0;const s=new Set;for(const v of t){p+=v.length;s.add(p)}return s};
  const pc=cuts(x),gc=cuts(r.tokens);for(const z of pc)if(!gc.has(z))errors.extra++;for(const z of gc)if(!pc.has(z))errors.missing++;
 });
 const val=Object.values(bySource);return {...counts,macro:val.reduce((t,[a,b,c])=>t+2*a/(b+c),0)/val.length,micro:2*counts.matched/(counts.predicted+counts.gold),errors};
}
const base={name:null,alpha:0,cap:0},arms=[base];
for(const name of Object.keys(ps))for(const alpha of [.25,.5,.75,1])for(const cap of [1,2,4])arms.push({name,alpha,cap});
const fit=arms.map(config=>({config,...evaluate(config,0)})).sort((a,b)=>b.macro-a.macro||b.micro-a.micro);
const winner=fit[0],baseFit=fit.find(x=>x.config.name===null);
const result={fitTop:fit.slice(0,10),baseFit,baseHeld:evaluate(base,1),winner,winnerHeld:evaluate(winner.config,1),strictNoAbbrFit:evaluate({...base,abbr:false},0),strictNoAbbrHeld:evaluate({...base,abbr:false},1)};
fs.writeFileSync('context-result-private.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
