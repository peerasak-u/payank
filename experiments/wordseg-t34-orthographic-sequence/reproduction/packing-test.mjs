import fs from'node:fs';import{createGrammar,unpackGrammar}from'./markov-runtime.mjs';
const meta=JSON.parse(fs.readFileSync('binary-wordness-packed.json')),raw=fs.readFileSync('binary-wordness-packed.bin'),p=createGrammar(unpackGrammar(meta,raw)),g=createGrammar(JSON.parse(fs.readFileSync('binary-wordness-grammar.json')));
const cache=process.argv[2],spans=fs.readFileSync(cache+'/abstract-spans-private.jsonl','utf8').trim().split('\n').map(JSON.parse),ids=new Set;
const records=fs.readFileSync(cache+'/examples-private.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r[0]!=='train');for(const r of records)ids.add(r[3]);
const score=z=>z[1].reduce((a,b,i)=>a+b-z[0][i],0)/4;let max=0;const out=[];
for(const id of ids){const q=spans[id][2],a=score(g.scoreSequences(q,2)),b=score(p.scoreSequences(q,2));max=Math.max(max,Math.abs(a-b));out.push([id,a,b])}
fs.writeFileSync(cache+'/packed-eval-scores-private.json',JSON.stringify(out));console.log(JSON.stringify({uniqueSpans:ids.size,maxDifference:max}));
