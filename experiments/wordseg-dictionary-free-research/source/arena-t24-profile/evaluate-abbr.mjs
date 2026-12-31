import fs from'node:fs';import{apply}from'./abbr-candidates.mjs';import{post}from'./package/base/rules.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=read('../t18-repair-data/dev.jsonl'),data=read('abbr-dev.jsonl'),ps=JSON.parse(fs.readFileSync('abbr-pred.json'));
let offset=0;for(const r of data){r.off=offset;offset+=r.cs.length}
const spans=t=>{let i=0,o=new Set;for(const v of t){if(v.trim())o.add(i+':'+(i+v.length));i+=v.length}return o},gold=rows.map(r=>spans(r.tokens)),fold=r=>parseInt(r.textSha256.slice(0,2),16)&1;
function evaluate(name,threshold,split){
 const bySource={},counts={n:0,exact:0,matched:0,predicted:0,gold:0},errors={extra:0,missing:0};
 for(const r of data){if(fold(rows[r.row])!==split)continue;const x=name==='original'?post(r.raw,{name:'mixed',abbr:true}):name==='none'?r.raw:apply(r.raw,r.cs,ps[name].slice(r.off,r.off+r.cs.length),threshold),p=spans(x),g=gold[r.row];if(x.join('')!==rows[r.row].text)throw Error('lossless');let c=0;for(const v of p)if(g.has(v))c++;const a=bySource[rows[r.row].source]??=[0,0,0];a[0]+=c;a[1]+=p.size;a[2]+=g.size;counts.n++;counts.exact+=+(c===p.size&&c===g.size);counts.matched+=c;counts.predicted+=p.size;counts.gold+=g.size;
 const cuts=t=>{let p=0;const s=new Set;for(const v of t){p+=v.length;s.add(p)}return s};const pc=cuts(x),gc=cuts(rows[r.row].tokens);for(const z of pc)if(!gc.has(z))errors.extra++;for(const z of gc)if(!pc.has(z))errors.missing++}
 const val=Object.values(bySource);return{name,threshold,...counts,macro:val.reduce((t,[a,b,c])=>t+2*a/(b+c),0)/val.length,micro:2*counts.matched/(counts.predicted+counts.gold),errors}
}
const arms=[];for(const name of Object.keys(ps))for(const threshold of [.3,.5,.7,.85,.95])arms.push(evaluate(name,threshold,0));const best=arms.sort((a,b)=>b.macro-a.macro||b.micro-a.micro)[0];
const res={fitTop:arms.slice(0,6),originalFit:evaluate('original',0,0),noneFit:evaluate('none',0,0),originalHeld:evaluate('original',0,1),noneHeld:evaluate('none',0,1),winnerHeld:evaluate(best.name,best.threshold,1)};
fs.writeFileSync('abbr-result-private.json',JSON.stringify(res,null,2));console.log(JSON.stringify(res,null,2))
