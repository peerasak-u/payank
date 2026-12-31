import fs from 'node:fs';
import {orthography,featureNames} from './orthography.mjs';
for(const p of process.argv.slice(2)){
 const lines=fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
 for(const r of lines){
  const w=r.word?.normalize('NFC');
  if(!w||!/^[ก-ฮะ-ฺเ-๎]+$/u.test(w))continue;
  const f=orthography(w);console.log(JSON.stringify({...r,word:w,x:featureNames.map(k=>f[k])}))
 }
}
// output deliberately private: etymology words are offline supervision, no runtime word list.
