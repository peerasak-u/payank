import fs from 'node:fs';
import {candidatesFor,merge} from './score.mjs';
const rows=fs.readFileSync(new URL('../t18-repair-data/dev.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const ref=rows.map(r=>({r,p:candidatesFor(r.text)}));
function spans(ts){let k=0;const o=new Set;for(const t of ts){if(t.trim())o.add(k+':'+(k+t.length));k+=t.length}return o}
function calc(x,threshold,penalty){let M=0,P=0,G=0,N=0,exact=0,merges=0;const by={};for(const {r,p}of x){const pred=threshold===1?p.toks:merge(r.text,p,threshold,penalty);if(pred.join('')!==r.text)throw Error('roundtrip');const g=spans(r.tokens),z=spans(pred),m=[...z].filter(t=>g.has(t)).length;M+=m;P+=z.size;G+=g.size;N++;const a=by[r.source]??=[0,0,0];a[0]+=m;a[1]+=z.size;a[2]+=g.size;exact+=+(m===z.size&&m===g.size);merges+=p.toks.length-pred.length}const v=Object.values(by);return {n:N,macro:v.reduce((t,[a,b,c])=>t+2*a/(b+c),0)/v.length,micro:2*M/(P+G),exact,merges,predicted:P,gold:G,matched:M}}
const fold=r=>parseInt(r.textSha256.slice(0,2),16)&1,fit=ref.filter(x=>fold(x.r)===0),held=ref.filter(x=>fold(x.r)===1);
let arms=[{threshold:1,penalty:0}];for(const threshold of [.5,.6,.7,.75,.8,.85,.9,.925,.95,.975])for(const penalty of [0,.5,1])arms.push({threshold,penalty});
const evaluated=arms.map(c=>({...c,fit:calc(fit,c.threshold,c.penalty)})).sort((a,b)=>b.fit.macro-a.fit.macro||b.fit.micro-a.fit.micro);
const winner=evaluated[0],base=evaluated.find(a=>a.threshold===1);
const result={winner:{...winner,held:calc(held,winner.threshold,winner.penalty)},base:{...base,held:calc(held,1,0)},fitTop:evaluated.slice(0,6),scope:'T25 merge-only residual candidate. Fit selected; held only reporting, no official.'};
fs.writeFileSync('merge-result-aggregate.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
