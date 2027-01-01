/** Independent deployed-runtime parity, raw training only. Data arrives on stdin, never saved. */
import fs from 'node:fs';import path from'node:path';import{pathToFileURL}from'node:url';
const root=process.env.PAYANK_WORKDIR||process.cwd(),P=process.cwd(),W=path.dirname(P);
const old=fs.readFileSync(root+'/t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse);
const d=[W+'/payank-t94-contrast-distill/final/clean-b18-mix-ep4',W+'/payank-t102-diverse-distill/final/clean-b18-mix-ep0'];
const models=[];
for(const p of d){const {createModel}=await import(pathToFileURL(p+'/base/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(p+'/result.json')),weights=fs.readFileSync(p+'/weights.bin'),{runs}=await import(pathToFileURL(p+'/base/syllable-features.mjs'));models.push({cfg,m:createModel(cfg,weights),runs})}
const input=fs.readFileSync(0,'utf8').trim().split('\n').map(JSON.parse);
let n=0,err=0,e=0;
for(const r of input){const a=old[r.i];if(!a||a.text!==r.text||a.tokens.join('')!==a.text)throw Error('raw mismatch');const cuts=new Set();let p=0;for(const t of a.tokens){p+=t.length;cuts.add(p)}
 for(let k=0;k<models.length;k++){const {m,cfg,runs}=models[k];const actual=new Map();for(const q of runs(r.text)){if(!q.thai)continue;const z=m.boundary(q.text);for(let x=1;x<z.length;x++)if(Number.isFinite(z[x]))actual.set(q.start+x,z[x]-cfg.threshold)}
  if(actual.size!==r.positions.length)throw Error('runtime positional grid mismatch row '+r.i);
  for(let j=0;j<r.positions.length;j++){const [pos,y,m1,m2]=r.positions[j],val=actual.get(pos),expected=k===0?m1:m2;if(+cuts.has(pos)!==y||val===undefined)throw Error('old cache text/label mismatch row '+r.i);
   err=Math.max(err,Math.abs(val-expected));if(Math.abs(val-expected)>0.0001)throw Error('runtime margin mismatch row '+r.i);if((val>0)!==(expected>0))e++;n++}
 }
}
console.log(JSON.stringify({verifiedRows:input.length,checkedModelPositions:n,maxAbsMarginDifference:err,signDifferences:e}));
