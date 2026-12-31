import fs from'node:fs';import{runs}from'./package/base/syllable-features.mjs';import{other,post}from'./package/base/rules.mjs';import{tokenize as orig}from'./package/node-loader.mjs';import{buildGraph,decode}from'./structured.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=read('../t18-repair-data/dev.jsonl'),f=read('dev-profile.jsonl'),model=JSON.parse(fs.readFileSync('length32.json')),prior=JSON.parse(fs.readFileSync('length-prior.json')),by=Array.from({length:rows.length},()=>[]);
f.forEach(x=>by[x.row].push(x));
const graphs=rows.map((r,i)=>runs(r.text).map(run=>run.thai?buildGraph(run.text,by[i].filter(x=>x.t>run.start&&x.t<run.end).map(x=>({...x,t:x.t-run.start})),model,prior):null));
function tok(r,i,lambda){let x=[];runs(r.text).forEach((run,k)=>x.push(...(run.thai?decode(graphs[i][k],lambda):other(run.text,{name:'mixed'}))));return post(x,{name:'mixed',abbr:true})}
const spans=t=>{let i=0,o=new Set;for(const v of t){if(v.trim())o.add(i+':'+(i+v.length));i+=v.length}return o};
const gold=rows.map(r=>spans(r.tokens)),fold=r=>parseInt(r.textSha256.slice(0,2),16)&1;
function evaluate(lambda,split){
 const bySource={},counts={n:0,exact:0,matched:0,predicted:0,gold:0},errors={extra:0,missing:0};
 rows.forEach((r,i)=>{if(fold(r)!==split)return;const x=tok(r,i,lambda),p=spans(x),g=gold[i];if(x.join('')!==r.text)throw Error('lossless');if(lambda===0&&JSON.stringify(x)!==JSON.stringify(orig(r.text)))throw Error('baseline parity '+i);
 let c=0;for(const v of p)if(g.has(v))c++;const a=bySource[r.source]??=[0,0,0];a[0]+=c;a[1]+=p.size;a[2]+=g.size;counts.n++;counts.exact+=+(c===p.size&&c===g.size);counts.matched+=c;counts.predicted+=p.size;counts.gold+=g.size;
 const cuts=t=>{let p=0;const s=new Set;for(const v of t){p+=v.length;s.add(p)}return s};const pc=cuts(x),gc=cuts(r.tokens);for(const z of pc)if(!gc.has(z))errors.extra++;for(const z of gc)if(!pc.has(z))errors.missing++});
 const val=Object.values(bySource);return{lambda,...counts,macro:val.reduce((t,[a,b,c])=>t+2*a/(b+c),0)/val.length,micro:2*counts.matched/(counts.predicted+counts.gold),errors};
}
const fit=[0,.1,.25,.5,1,2].map(l=>evaluate(l,0)).sort((a,b)=>b.macro-a.macro||b.micro-a.micro),winner=fit[0];
const result={fit,baselineHeld:evaluate(0,1),winnerHeld:evaluate(winner.lambda,1)};fs.writeFileSync('structured-result-private.json',JSON.stringify(result,null,2));console.log(result)
