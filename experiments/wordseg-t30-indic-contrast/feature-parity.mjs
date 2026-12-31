import fs from'node:fs';import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';import{features as old}from'./features.mjs';import{features as fast}from'./features-fast.mjs';
const C=JSON.parse(fs.readFileSync('contrast-private.json')),N=fs.readFileSync('../t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);let count=0;
for(const r of [...C,...N])for(const q of runs(r.text)){if(!q.thai)continue;const a=[...old(q.text)],b=[...fast(q.text)];if(a.length!==b.length)throw Error('size');for(let i=0;i<a.length;i++){if(a[i].t!==b[i].t||a[i].f.some((x,j)=>x!==b[i].f[j]))throw Error('feature mismatch');count++}}
console.log(JSON.stringify({textInputs:C.length+N.length,exactFeaturePositions:count}))
