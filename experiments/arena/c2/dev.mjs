import fs from 'node:fs';
import {tokenize,boundary} from './runtime.mjs';
const rows=fs.readFileSync('../../s3/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse),m={},u={g:0,p:0,c:0};
function spans(a){let p=0;return new Set(a.map(t=>{let q=p;p+=t.length;return q+':'+p}))}
for(const r of rows){const got=tokenize(r.text);if(got.join('')!==r.text)throw Error('lossless');const g=spans(r.tokens),p=spans(got),c=[...p].filter(x=>g.has(x)).length;const s=m[r.source]??=([]);s.push([g.size,p.size,c]);u.g+=g.size;u.p+=p.size;u.c+=c}
const by=Object.fromEntries(Object.entries(m).map(([k,a])=>{const s=a.reduce((r,v)=>r.map((x,i)=>x+v[i]),[0,0,0]);return[k,2*s[2]/(s[0]+s[1])]}));
const a=Object.entries(by).filter(([k])=>k.startsWith('authored')||k.startsWith('contrast')||k.startsWith('dual')).map(([,v])=>v),b=Object.entries(by).filter(([k])=>!k.startsWith('authored')&&!k.startsWith('contrast')&&!k.startsWith('dual')).map(([,v])=>v);
const f=.5*(a.reduce((x,y)=>x+y,0)/a.length+b.reduce((x,y)=>x+y,0)/b.length)
const sample=Array.from({length:100},(_,i)=>rows[Math.floor(i*rows.length/100)].text);for(let j=0;j<3;j++)sample.forEach(tokenize);
let ms=[];for(let j=0;j<7;j++){const t=performance.now();sample.forEach(tokenize);ms.push(performance.now()-t)}
ms.sort((a,b)=>a-b);
console.log(JSON.stringify({macro:f,micro:2*u.c/(u.g+u.p),by,latencyMs:ms[3],n:rows.length,chars100:sample.join('').length},null,2));
