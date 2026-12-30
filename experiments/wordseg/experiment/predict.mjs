import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {tokenize} from './runtime.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const freeze=JSON.parse(fs.readFileSync('models/frozen.json'));
if(hash(fs.readFileSync('runtime.mjs'))!==freeze.runtimeHash)throw Error('runtime changed after freeze');
for(const [f,h] of Object.entries(freeze.payankFiles))if(hash(fs.readFileSync('../repo/dist/'+f))!==h)throw Error('Payank changed');
const lexData=fs.readFileSync('models/lex.json');if(hash(lexData)!==freeze.lexHash)throw Error('lexicon changed');
const lex=new Set(JSON.parse(lexData));
const ids=[...freeze.ids,'intl'];
const seg=new Intl.Segmenter('th',{granularity:'word'});
const sets=process.argv.slice(2);if(!sets.length)throw Error('specify benchmark set names');
for(const name of sets){
 const rows=fs.readFileSync('../benchmark/data/'+name+'.jsonl','utf8').trim().split('\n').map(l=>{const {id,text}=JSON.parse(l);return {id,text}});
 for(const id of ids){
  let fn; if(id==='intl')fn=t=>Array.from(seg.segment(t),s=>s.segment);else{const m=freeze.trials.find(x=>x.id===id),b=fs.readFileSync('models/'+id+'.bin');if(hash(b)!==m.sha256)throw Error('weights changed');const w=new Int8Array(b.buffer,b.byteOffset,b.length);fn=t=>tokenize(t,w,m.mode,m.threshold,m.mode==='lex'?lex:null)}
  const dir=path.join('../predictions',id);fs.mkdirSync(dir,{recursive:true});const t=performance.now();let chars=0;
  const result=rows.map(({id,text})=>{const tokens=fn(text);if(tokens.join('')!==text)throw Error('non-lossless tokenization for row '+id);chars+=text.length;return JSON.stringify({id,tokens})});
  fs.writeFileSync(path.join(dir,name+'.jsonl'),result.join('\n')+'\n');console.log(name,id,rows.length,Math.round(chars/((performance.now()-t)/1000))+' UTF16 units/sec');
 }
}
