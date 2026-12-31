/** Post-freeze diagnostics. Cue cohorts are not gold etymology classes. */
import fs from 'node:fs';
import {segment}from'../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
const rows=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse);
const partition=JSON.parse(fs.readFileSync('partition-private.json')),ids=new Set(partition.held);
const targetByRow=new Map;
for(const g of partition.groups.filter(g=>g.fold===1))for(const i of g.goldRows){const x=targetByRow.get(i)||new Set;x.add(g.target);targetByRow.set(i,x)}
const models=[
  ['base41', (await import('../arena-t26-lexical-dropout/package-base41/node-loader.mjs')).tokenize],
  ['loan69', (await import('./package-loan69/node-loader.mjs')).tokenize],
];
function classes(w){
 const sy=segment(w,{lexicon:false,context:false}),a=sy[0]?.analysis,b=sy[1]?.analysis,n=sy[0]?.text||'';
 const result=['all'];
 if(sy.length>=2&&a&&(!a.coda&&n.length<=3&&(!/่|้|๊|๋/u.test(n))))result.push('first_short_open_or_implicit');
 if(sy.length>=2&&a&&n.length<=3&&(/[งญณนม]/u.test(a.coda||'')||/ำ/u.test(n)))result.push('first_short_nasal_or_am');
 if(sy.some(t=>/[จญรล]/u.test(t.analysis?.coda||'')))result.push('written_coronal_coda');
 if(/[์]/u.test(w))result.push('silent_mark');
 if(/[็๊๋]/u.test(w))result.push('short_or_unusual_tone_mark');
 if(sy.some(t=>t.kind==='unknown'||/[ซฟฮ]/u.test(t.analysis?.coda||'')))result.push('unknown_or_foreign_like_coda');
 if(/[ฎฏฐฑฒณธภศษฬฤฦ]/u.test(w)||/รร/u.test(w))result.push('indic_like_spelling');
 return result;
}
function spans(ts){let a=0;const s=new Map;for(const t of ts){s.set(a+':'+(a+t.length),t);a+=t.length}return s}
const result={};
for(const [arm,tokenize]of models){
 const c={};for(const i of ids){const r=rows[i],ps=tokenize(r.text);if(ps.join('')!==r.text)throw Error('roundtrip');const p=spans(ps),gold=spans(r.tokens);for(const [k,t]of gold){if(!targetByRow.get(i)?.has(t))continue;for(const group of classes(t)){const m=c[group]??={matched:0,total:0};m.total++;m.matched+=+p.has(k)}}}
 for(const m of Object.values(c))m.recall=m.matched/m.total;
 result[arm]=c;
}
fs.writeFileSync('cue-held-aggregate.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
