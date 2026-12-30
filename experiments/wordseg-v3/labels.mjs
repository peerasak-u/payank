import fs from 'node:fs';
const seg=new Intl.Segmenter('th',{granularity:'word'});
for(const n of ['train','dev']){
 const rows=fs.readFileSync('data/'+n+'-raw.jsonl','utf8').trim().split('\n').map(JSON.parse);
 for(const r of rows){
  if(!r.tokens){r.tokens=[...seg.segment(r.text)].map(x=>x.segment);r.teacher='Intl.Segmenter'}
  if(r.tokens.join('')!==r.text)throw Error('bad reconstruction');
  r.weight={authored:1,syntheticNER:.85,wiki:.7,tatoeba:.7}[r.source];
 }
 fs.writeFileSync('data/'+n+'.jsonl',rows.map(x=>JSON.stringify(x)).join('\n')+'\n')
}
