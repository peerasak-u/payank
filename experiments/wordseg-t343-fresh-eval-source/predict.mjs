import fs from 'node:fs';
const rows=fs.readFileSync('held-references-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse);
const arms=['T131-live','T340-full','T345-rounded-full'],paths=['../../payank-recover/experiments/wordseg-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/node-loader.mjs','../T340-natural-distill-frozen/packages/b20-6101-ep4/runtime.mjs','../../payank-restore-verification-T345/package/runtime.mjs'];
const models=await Promise.all(paths.map(p=>import(p)));
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push(at+':'+(at+t.length));at+=t.length}return a;}
let out=[];
for(const r of rows){
 const gold=[spans(r.A),spans(r.B)], c=models.map(m=>{
   const tok=m.tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const pred=new Set(spans(tok));
   return gold.map(g=>[g.filter(x=>pred.has(x)).length,pred.size,g.length]);
 });
 out.push({source:r.source,strict:r.strict,c});
}
fs.writeFileSync('counts-private.json',JSON.stringify({arms,rows:out}));console.log('scored',out.length,'rows');
