// Independent dev-only study of full-text word F1. No benchmark data or scores.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {RULES,other,post} from './rules.mjs';import {runs} from '../wordseg-v8/work/features.mjs';
const dev=JSON.parse(JSON.stringify(fs.readFileSync('../wordseg-v8/work/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse)));
function spans(tokens){let o=0,g=[];for(const t of tokens){for(const a of t.matchAll(/\S+/g))g.push((o+a.index)+':'+(o+a.index+a[0].length));o+=t.length}return g}
function score(rows,pred){const c={};for(let i=0;i<rows.length;i++){const r=rows[i],p=pred[i];if(p.join('')!==r.text)throw Error('lossless');const g=new Set(spans(r.tokens)),a=new Set(spans(p)),v=c[r.source]??=[0,0,0];for(const t of a)if(g.has(t))v[0]++;v[1]+=a.size;v[2]+=g.size}
 const sources=Object.fromEntries(Object.entries(c).map(([k,[t,p,g]])=>[k,2*t/(p+g)])),x=Object.entries(sources).filter(([k])=>/^(authored|contrast|dual)/.test(k)).map(z=>z[1]),y=Object.entries(sources).filter(([k])=>!/^(authored|contrast|dual)/.test(k)).map(z=>z[1]);return {f1:.5*x.reduce((a,b)=>a+b)/x.length+.5*y.reduce((a,b)=>a+b)/y.length,sources}}
const rt=dev.map(r=>{let o=0;const g=r.tokens.map(t=>{const start=o;o+=t.length;return {start,end:o,text:t}});return runs(r.text).map(a=>({...a,oracle:g.filter(t=>t.end>a.start&&t.start<a.end).map(t=>r.text.slice(Math.max(t.start,a.start),Math.min(t.end,a.end)))}))});
const oraclev=RULES.map(v=>({...v,...score(dev,rt.map(rr=>post(rr.flatMap(r=>r.thai?r.oracle:other(r.text,v)),v)))})).sort((a,b)=>b.f1-a.f1);
console.log('ORTHOGRAPHY ORACLE',oraclev.map(x=>[x.name,x.abbr,x.f1]));
// Evaluate actual package on each Thai run once, then all generic rules, across
// the predeclared independently dev-selected families. Never inspect official scores.
const models={'v10masked':'../wordseg-v10/work','v10wide':'../wordseg-v10/work-widehash','v11':'../wordseg-v11/work'};
const result=JSON.parse(fs.readFileSync('../wordseg-v12/study-results.json')).variants.map(r=>({...r,dir:r.dir}));for(const [name,dir] of Object.entries(models)){
 const f=JSON.parse(fs.readFileSync(dir+'/models/frozen.json')),m=await import(pathToFileURL(path.resolve(dir,'payload',f.selection.id,'node-loader.mjs')));
 const rows=rt.map(rr=>rr.map(r=>r.thai?{...r,p:m.tokenize(r.text)}:r));
 for(const v of RULES){const p=rows.map(rr=>post(rr.flatMap(r=>r.thai?r.p:other(r.text,v)),v)),s=score(dev,p);result.push({name,dir,modelId:f.selection.id,rule:v,...s});}
 console.log('full dev',name,result.filter(x=>x.name===name).sort((a,b)=>b.f1-a.f1).slice(0,3).map(x=>[x.rule,x.f1]));
}
result.sort((a,b)=>b.f1-a.f1);fs.writeFileSync('study-results.json',JSON.stringify({devSha256:'827c52de9270d07fa0e96e3f234b3be5962a76e1024530df0eaa73b7ffc2e756',selection:'full-text independent dev including non-Thai, same source macro weights; no official test scores read',oracle:oraclev,variants:result,selected:result[0]},null,2));console.log('SELECTED_FULL_DEV',result[0]);
