// Verification-only additional original synthetic holdout, not used for model selection.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),norm=s=>s.normalize('NFC').replace(/\s+/g,'');
const all=read('wordseg-v8/data/diagnostic.jsonl'),corpus=new Set([...read('wordseg-v8/work/data/train.jsonl'),...read('wordseg-v8/work/data/dev.jsonl')].map(r=>norm(r.text)));
const rows=all.filter(r=>!corpus.has(norm(r.text)));
function spans(tokens){let o=0,g=[];for(const t of tokens){for(const a of t.matchAll(/\S+/g))g.push((o+a.index)+':'+(o+a.index+a[0].length));o+=t.length}return new Set(g)}
let results=[];for(const dir of process.argv.slice(2)){const f=JSON.parse(fs.readFileSync(dir+'/models/frozen.json')),id=f.selection.id,m=await import(pathToFileURL(path.resolve(dir,'payload',id,'node-loader.mjs')));let n=0,p=0,g=0,t=0;
 for(const r of rows){const pred=m.tokenize(r.text);if(pred.join('')!==r.text)throw Error('lossless');const a=spans(pred),b=spans(r.tokens);for(const x of a)if(b.has(x))t++;p+=a.size;g+=b.size;n++}
 const o={id,dir,rows:n,wordF1:2*t/(p+g),rawBytes:f.size?.rawBytes};results.push(o);console.log(id,o.wordF1,n)
}
const out={purpose:'Additional held-out original multi-register synthetic sentences only, not official or selection data; no benchmark inputs or errors.',source:'V8 sealed predicate/object combinations',sourceSha256:createHash('sha256').update(fs.readFileSync('wordseg-v8/data/diagnostic.jsonl')).digest('hex'),sourceRows:all.length,excludedExactTrainDevOverlap:all.length-rows.length,results};
fs.writeFileSync('overnight-diagnostic.json',JSON.stringify(out,null,2));
