import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
const rows=fs.readFileSync('../t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>parseInt(r.textSha256.slice(0,2),16)%2===0).slice(0,100).map(r=>r.text);
const M=[['base41',(await import('../arena-t26-lexical-dropout/package-base41/node-loader.mjs')).tokenize],['loan69',(await import('./package-loan69/node-loader.mjs')).tokenize]];
const run=fn=>{let n=0;for(const s of rows){const p=fn(s);if(p.join('')!==s)throw Error('roundtrip');n+=p.length}return n};
for(const [arm,fn]of M){for(let j=0;j<4;j++)run(fn)}
const scores={};for(let j=0;j<7;j++)for(const [arm,fn]of M.slice(j%2).concat(M.slice(0,j%2))){const t=performance.now();run(fn);(scores[arm]??=[]).push(performance.now()-t)}
const out={rows:rows.length,characters:rows.reduce((a,s)=>a+s.length,0),scores,median:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,v.slice().sort((a,b)=>a-b)[3]])),note:'Interleaved warmed Node timings on shared cloud CPU; excludes init, includes round-trip assertion.'};
fs.writeFileSync('speed-aggregate.json',JSON.stringify(out,null,2));console.log(out);
