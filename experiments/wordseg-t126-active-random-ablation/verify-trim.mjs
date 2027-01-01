/** Source formatting trim verification on fit-only raw text; never official/held. */
import fs from'node:fs';import path from'node:path';import{pathToFileURL}from'node:url';
const W=path.dirname(process.cwd()),R=process.env.PAYANK_WORKDIR||process.cwd();
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const rows=read(R+'/t18-repair-data/dev.jsonl').filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0);
for(const d of ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context'])rows.push(...read(W+'/'+d+'/dataset-final-private.jsonl').filter(r=>r.partition==='fit'));
const a=JSON.parse(fs.readFileSync('trim-aggregate.json')),f=JSON.parse(fs.readFileSync('frozen-fit.json'));
for(const id of f.selected){const {tokenize:x}=await import(pathToFileURL(process.cwd()+'/final/'+id+'/node-loader.mjs')),{tokenize:y}=await import(pathToFileURL(process.cwd()+'/trimmed/'+id+'/node-loader.mjs'));for(const r of rows)if(JSON.stringify(x(r.text))!==JSON.stringify(y(r.text)))throw Error('trim parity '+id);a.models[id].exactFitRawParity=rows.length}
fs.writeFileSync('trim-aggregate.json',JSON.stringify(a,null,2)+'\n');console.log({rows:rows.length,models:f.selected.length})
