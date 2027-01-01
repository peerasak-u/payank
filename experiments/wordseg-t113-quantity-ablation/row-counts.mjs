import fs from 'node:fs';
const R=process.env.PAYANK_WORKDIR||process.cwd();
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const input=fs.readFileSync('../payank-t101-diverse-growth/clean-train-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const base=8222;
if(input.length!==9270 || input.slice(0,base).some(r=>r.source!=='T93-clean-v9') || input.slice(base).some(r=>r.source!=='T98-diverse'))throw Error('unexpected dataset order');
let offset=0;const out=[];
for(let i=base;i<input.length;i++){
 const r=input[i],mask=new Set(r.maskPositions),n=runs(r.text).filter(q=>q.thai).reduce((n,q)=>n+[...features(q.text)].filter(v=>!mask.has(q.start+v.t)).length,0);
 out.push({start:offset,n,source:r.priorSource??r.contextSource??r.source,band:r.text.length<40?'short':r.text.length<80?'medium':'long'});offset+=n;
}
if(offset!==32098)throw Error('position count '+offset);
fs.writeFileSync('row-counts-private.json',JSON.stringify(out)+'\n');
