/* Reconstruct independent V2+V3+V4 training material. No benchmark read. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const v3dir=process.env.V3_DATA_DIR||'../clean/data';
const seg=new Intl.Segmenter('th',{granularity:'word'});
const v1=read('source-v1/train.jsonl').map(r=>({...r,source:'authored-v2',weight:1}));
const v2=read('source-v2/data/train-new.jsonl').map(r=>({...r,source:'authored-v2',weight:1}));
const wiki=read('source-v2/data/wiki.jsonl').map(r=>({text:r.text,tokens:[...seg.segment(r.text)].map(t=>t.segment),source:'wiki',weight:.65}));
const v3=read(v3dir+'/train.jsonl').map(r=>({...r,source:r.source==='authored'?'authored-v3':r.source}));
const c=read('data/contrast-train.jsonl').map(r=>({...r,weight:1.2}));
const seen=new Set,train=[];
for(const r of [...c,...v3,...v1,...v2,...wiki]){if(seen.has(r.text))continue;seen.add(r.text);if(r.tokens.join('')!==r.text)throw Error('invalid gold');train.push({text:r.text,tokens:r.tokens,source:r.source,weight:r.weight})}
const manual=fs.readFileSync('source-v2/data/dev-manual.txt','utf8').trim().split('\n').map(s=>({text:s.replaceAll('|',''),tokens:s.split('|'),source:'authored-v2',weight:1}));
const orig=read('source-v1/dev.jsonl').filter((_,i)=>i%3===0).map(r=>({...r,source:'authored-v2',weight:1}));
const n=read('source-v2/data/dev-new.jsonl').map(r=>({...r,source:'authored-v2',weight:1}));
const d3=read(v3dir+'/dev.jsonl').map(r=>({...r,source:r.source==='authored'?'authored-v3':r.source}));
const d4=read('data/contrast-dev.jsonl').map(r=>({...r,weight:1}));
const dev=[];for(const r of [...d4,...d3,...orig,...n,...manual]){if(seen.has(r.text))continue;seen.add(r.text);if(r.tokens.join('')!==r.text)throw Error('bad dev');dev.push({text:r.text,tokens:r.tokens,source:r.source,weight:r.weight})}
for(const [name,rows] of [['train',train],['dev',dev]]){
 const content=rows.map(x=>JSON.stringify(x)).join('\n')+'\n';fs.writeFileSync('data/'+name+'.jsonl',content);
 const count={};for(const r of rows)count[r.source]=(count[r.source]||0)+1;
 console.log(name,rows.length,rows.reduce((a,r)=>a+r.text.length,0),count,createHash('sha256').update(content).digest('hex'))
}
