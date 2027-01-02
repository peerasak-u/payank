import fs from 'node:fs';
const rows=fs.readFileSync('held-references-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse);
const arms=['base','repeat','new'];
const {createModel}=await import('../T342-seed-soup/runtime-rounded/runtime.mjs');
const models=arms.map(a=>[0,1,2].map(f=>{const p='../T342-seed-soup/rounded-'+a+'-f'+f;return createModel(JSON.parse(fs.readFileSync(p+'-config.json')),new Int8Array(fs.readFileSync(p+'-weights-private.bin')));}));
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push(at+':'+(at+t.length));at+=t.length}return a;}
let out=[];
for(const r of rows){const gold=[spans(r.A),spans(r.B)];const c=models.map(arm=>arm.map(m=>{const tok=m.tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const pred=new Set(spans(tok));return gold.map(g=>[g.filter(x=>pred.has(x)).length,pred.size,g.length]);}));out.push({source:r.source,strict:r.strict,c});}
fs.writeFileSync('fold-counts-private.json',JSON.stringify({arms,rows:out}));console.log('scored',out.length,'rows');
