import fs from 'node:fs';import crypto from 'node:crypto';
import {createModel} from '../../arena-t25-nodict-contrast/package/base/runtime.mjs';
import {learnedPost} from '../../arena-t25-nodict-contrast/package/learned-abbr.mjs';
const input='../../t18-repair-data/dev.jsonl',prefix=process.env.PILOT_PREFIX||'';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const lines=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
if(sha(fs.readFileSync(input))!=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0')throw Error('dev pin');
const rows=lines(input),split=r=>parseInt(sha(r.text).slice(0,2),16)%2;
if(rows.length!==339||rows.filter(r=>split(r)===0).length!==165)throw Error('dev split');
const span=ts=>{let p=0,s=[];for(const t of ts){let q=p;p+=t.length;if(t.trim())s.push(q+':'+p)}return s};
const ends=ts=>{const r=new Set();let o=0;for(const t of ts){o+=t.length;r.add(o)}return r};
const modelFor=arm=>createModel(JSON.parse(fs.readFileSync(prefix+arm+'.json')),fs.readFileSync(prefix+arm+'.bin'));
function calc(records,m,th){
 let G=0,P=0,T=0,exact=0,extra=0,missing=0;const src={};
 for(const r of records){
  let got=m.tokenize(r.text,th);if(/[.ฯ]/u.test(r.text))got=learnedPost(got);
  if(got.join('')!==r.text)throw Error('lossless');
  const gold=new Set(span(r.tokens)),p=span(got),n=p.filter(x=>gold.has(x)).length;const s=src[r.source]??=[0,0,0];
  s[0]+=gold.size;s[1]+=p.length;s[2]+=n;G+=gold.size;P+=p.length;T+=n;
  if(n===p.length&&n===gold.size)exact++;
  const pc=ends(got),gc=ends(r.tokens);for(const x of pc)if(!gc.has(x))extra++;for(const x of gc)if(!pc.has(x))missing++;
 }
 const by=Object.fromEntries(Object.entries(src).map(([k,[g,p,t]])=>[k,2*t/(g+p)]));
 return{macro:Object.values(by).reduce((a,b)=>a+b,0)/Object.keys(by).length,micro:2*T/(G+P),n:records.length,exact,extra,missing,by}
}
const arms=['control','criterion-head'];
const fit=rows.filter(r=>split(r)===0);
const selected={};
for(const arm of arms){
 const m=modelFor(arm),grid=[];
 for(let q=-8;q<=8;q++){const threshold=q*.25;grid.push({threshold,...calc(fit,m,threshold)})}
 grid.sort((a,b)=>b.macro-a.macro||b.micro-a.micro);
 selected[arm]={...grid[0],sha256:sha(fs.readFileSync(prefix+arm+'.bin'))};
}
const winner=arms.slice().sort((a,b)=>selected[b].macro-selected[a].macro||selected[b].micro-selected[a].micro)[0];
fs.writeFileSync(prefix+'criterion-fit-frozen.json',JSON.stringify({winner,selected},null,2));
const held=rows.filter(r=>split(r)===1),out={};
for(const arm of arms){out[arm]={fit:selected[arm],held:calc(held,modelFor(arm),selected[arm].threshold)}}
const d={winner,arms:out,method:'Independent pinned dev 165 fit / 174 held; group by text SHA. Threshold selected on fit only; all held scores after model-weight and threshold freeze. Exact JS base runtime + strict shape abbreviation model from T25. No official benchmark.'}
fs.writeFileSync(prefix+'criterion-pilot-aggregate.json',JSON.stringify(d,null,2));console.log(JSON.stringify(d,null,2));
