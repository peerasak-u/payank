import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd();

async function fitRows(file,fn){const out=[];for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const r=JSON.parse(l);if(fn(r))out.push({text:r.text,tokens:r.tokens,source:r.source,domain:r.domain,category:r.category})}return out}
const data={old:await fitRows(R+'/t18-repair-data/dev.jsonl',r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0)};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage'],['T109','payank-t109-name-context']])data[k]=await fitRows(W+'/'+d+'/dataset-final-private.jsonl',r=>r.partition==='fit');

const fit=JSON.parse(fs.readFileSync('cap-frozen-fit.json')),comb=JSON.parse(fs.readFileSync('combined-cap-aggregate.json'));
const configs=[...fit.arms.map(a=>({name:'T127-'+a.id,raw:P+'/final/'+a.id,trim:P+'/trimmed/'+a.id})),...comb.arms.filter(a=>a.underCap).map(a=>({name:'T122-'+a.id,raw:P+'/combined-final/'+a.id,trim:P+'/combined-trimmed/'+a.id}))];
const rows=Object.values(data).flat(),result={scope:'Fit-only tokenizer parity raw versus lossless rANS+trim; no held or benchmark output. T127 all 16 candidate checkpoints and T122 cap-eligible references.',fitRows:rows.length,models:{}};
for(const c of configs){
 const a=(await import(pathToFileURL(c.raw+'/node-loader.mjs'))).tokenize,b=(await import(pathToFileURL(c.trim+'/node-loader.mjs'))).tokenize;let n=0;
 for(const r of rows){const p=a(r.text),q=b(r.text);if(p.length!==q.length||p.some((x,i)=>x!==q[i]))throw Error('parity '+c.name);n++}
 result.models[c.name]={exactRows:n};console.log(c.name,n);
}
fs.writeFileSync('fit-parity-aggregate.json',JSON.stringify(result,null,2)+'\n')
