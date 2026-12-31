import fs from'node:fs';import{sequences}from'./sequence.mjs';import{orthography,featureNames}from'../arena-t33-spelling-class/orthography.mjs';
for(const f of process.argv.slice(2)){
 const a=fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse);
 for(const r of a){const w=r.word.normalize('NFC');if(!/^[ก-ฮะ-ฺเ-๎]+$/u.test(w))continue;const x=orthography(w);console.log(JSON.stringify({...r,word:w,x:featureNames.map(k=>x[k]),seq:sequences(w)}))}
}
