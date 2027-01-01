import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';import{unpackWeights}from'./unpack.mjs';
const P=process.cwd(),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd();const f=JSON.parse(fs.readFileSync('frozen-fit.json')),p=JSON.parse(fs.readFileSync('pack-aggregate.json'));
const result={scope:'All 8 lossless restored weight SHA verified; raw/final vs trimmed output parity on same frozen fit only for selected per-arm and size winner; no held or official read.',models:{},allWeightParity:0};
for(const[id,v]of Object.entries(p.models)){const b=unpackWeights(fs.readFileSync('trimmed/'+id+'/weights.rans'));const hash=crypto.createHash('sha256').update(b).digest('hex');if(hash!==v.weightSha256)throw Error(id+' byte parity');result.allWeightParity++}
const files=[['old',R+'/t18-repair-data/dev.jsonl'],...['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context'].map(d=>[d,W+'/'+d+'/dataset-final-private.jsonl'])];const texts=[];
for(const [k,file]of files)for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const r=JSON.parse(l);if(k==='old'?((parseInt(r.textSha256.slice(0,2),16)&1)===0):r.partition==='fit')texts.push(r.text)}
for(const id of new Set([...f.selected,f.bestWithin60219Bytes,f.best,JSON.parse(fs.readFileSync('comparison-aggregate.json')).bestWithin67725Bytes.id])){
 const a=(await import(pathToFileURL(P+'/final/'+id+'/node-loader.mjs'))).tokenize,b=(await import(pathToFileURL(P+'/trimmed/'+id+'/node-loader.mjs'))).tokenize;
 for(const text of texts)if(JSON.stringify(a(text))!==JSON.stringify(b(text)))throw Error(id+' prediction parity');
 result.models[id]={fitRows:texts.length,allExact:true};
}
fs.writeFileSync('parity-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result.allWeightParity,Object.keys(result.models).length,texts.length);
