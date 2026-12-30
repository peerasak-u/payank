import fs from 'node:fs';import {createHash} from 'node:crypto';
const D='data',read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),seg=new Intl.Segmenter('th',{granularity:'word'}),sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const src='../../../sources/talpco/tha/data_tha-token.txt';
const tal=fs.readFileSync(src,'utf8').trim().split(/<EOS>\r?\n?/).map(block=>block.trim().split(/\r?\n/)).filter(x=>x.length>1);
const auxTrain=[],auxDev=[];for(const [id,...toks] of tal){if(!/^\d+$/.test(id))continue;
 const text=toks.join('');if(!text||text.length>400)continue;const boundaries=[0];let p=0;for(const t of toks){p+=t.length;boundaries.push(p)}
 const r={text,tokens:[...seg.segment(text)].map(s=>s.segment),source:'talpco-weakword',weight:.55,morphRanges:[{start:0,end:p,boundaries}],morphWeight:1.0};
 (Number(id)%11===0?auxDev:auxTrain).push(r)
}
const oldTrain=read('../wordseg-v4/data/train.jsonl'),oldDev=read('../wordseg-v4/data/dev.jsonl');
const dualTrain=read(D+'/dual-train.jsonl'),dualDev=read(D+'/dual-dev.jsonl');
function wiki(name){return read(D+'/wiki-new-'+name+'.jsonl').map(r=>({text:r.text,tokens:[...seg.segment(r.text)].map(t=>t.segment),source:'wiki-new',weight:.8}))}
const seen=new Set,records={};function merge(name,rows){const a=[];for(const r of rows){if(seen.has(r.text))continue;seen.add(r.text);if(r.tokens.join('')!==r.text)throw Error('bad text');a.push(r)}const p=D+'/'+name+'.jsonl';fs.writeFileSync(p,a.map(x=>JSON.stringify(x)).join('\n')+'\n');const sources={};for(const r of a)sources[r.source]=(sources[r.source]||0)+1;records[name]={records:a.length,chars:a.reduce((s,r)=>s+r.text.length,0),sources,sha256:sha(p)};console.log(name,records[name]);return a}
// Ensure independent development precedence before constructing training union.
merge('dev',[...dualDev,...auxDev,...oldDev,...wiki('dev')]);
merge('train',[...dualTrain,...auxTrain,...oldTrain,...wiki('train')]);
fs.writeFileSync(D+'/lineage.json',JSON.stringify({talpco:{source:'https://github.com/matbahasa/TALPCo',revision:'eb4746249830e2c0a8b192a464a74616da3e0453',license:'CC BY 4.0',sha256:sha(src),annotation:'DeepCut initially, checked/corrected by Sunisa Wittayapanyanon and Yuka Sato; minimal meaningful unit guideline. Not used as word gold.'},v4train:sha('../wordseg-v4/data/train.jsonl'),v4dev:sha('../wordseg-v4/data/dev.jsonl'),wikiManifest:sha(D+'/source-wiki-new.json'),records},null,2));
