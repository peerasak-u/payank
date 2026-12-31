// Verify feature extraction fast path against the released runtime on all diagnostics.
import fs from'node:fs';import {runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';import{features as old}from'./features.mjs';import{features as fast}from'./features-fast.mjs';
const P=JSON.parse(fs.readFileSync('partition-private.json')),r=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse),e=fs.readFileSync('../t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const texts=[...P.fit.map(i=>r[i].text),...P.held.map(i=>r[i].text),...e.map(x=>x.text)];let n=0;
for(const t of texts)for(const q of runs(t)){if(!q.thai)continue;const a=[...old(q.text)],b=[...fast(q.text)];if(a.length!==b.length)throw Error('count');for(let i=0;i<a.length;i++){if(a[i].t!==b[i].t||a[i].f.some((v,j)=>v!==b[i].f[j]))throw Error('feature parity');n++}}
console.log(JSON.stringify({texts:texts.length,exactFeaturePositions:n}))
