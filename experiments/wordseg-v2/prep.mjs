import fs from 'node:fs';
import {segment as syllables} from './payank/dist/index.js';
import {runs,slots} from './runtime.mjs';
const get=n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const train=[...get('train-v1'),...get('train-new')],wiki=get('wiki');
const counts=new Uint32Array(4*65536);
function inc(k,key){for(const i of slots(k,key))counts[i]++}
for(const row of wiki)for(const r of runs(row.text)){
 if(!r.thai)continue;const sy=syllables(r.text,{lexicon:false,context:false});
 for(let j=0;j<sy.length;j++){inc(0,sy[j].text);if(j+1<sy.length)inc(1,sy[j].text+'|'+sy[j+1].text)}
}
// Standalone probability comes from *authored gold* only, never the pseudo labels.
for(const row of train){
 let off=0;const ends=new Set([0]);for(const token of row.tokens){off+=token.length;ends.add(off)}
 for(const r of runs(row.text))if(r.thai)for(const sy of syllables(r.text,{lexicon:false,context:false})){
  const a=ends.has(r.start+sy.start),b=ends.has(r.start+sy.end);inc(a&&b?2:3,sy.text)
 }
}
const q=Uint8Array.from(counts,c=>Math.min(255,Math.round(Math.log2(c+1)*10)));
fs.writeFileSync('models/stats.bin',q)
const teacher=new Intl.Segmenter('th',{granularity:'word'});
const pseudo=wiki.map(r=>({text:r.text,tokens:[...teacher.segment(r.text)].map(t=>t.segment),doc:r.doc}));
fs.writeFileSync('data/wiki-pseudo.jsonl',pseudo.map(x=>JSON.stringify(x)).join('\n')+'\n');
console.log('Stats',q.length, 'pseudo',pseudo.length, 'authored',train.length)
