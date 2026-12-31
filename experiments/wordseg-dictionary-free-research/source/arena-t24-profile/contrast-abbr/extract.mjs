import fs from'node:fs';import{rawTokenize}from'../extract-abbr.mjs';import{candidates}from'../abbr-candidates.mjs';
const rows=JSON.parse(fs.readFileSync('contrast-abbr/rows-private.json'));let n=0;
const out=rows.map(r=>{const raw=rawTokenize(r.text),cs=candidates(raw);const chosen=cs.map(c=>({...c,admitted:r.kind==='negative'?c.start<=r.punct&&c.end>r.punct:c.start<r.b&&c.end>r.a,y:+(r.kind==='positive'&&c.start===r.a&&c.end===r.b)}));n+=chosen.length;return {...r,raw,cs:chosen}});
fs.writeFileSync('contrast-abbr/features-private.json',JSON.stringify(out));console.log('candidates',n)
