import fs from 'node:fs';import path from 'node:path';import {load,verify,ids} from './model.mjs';
verify();const dir=process.env.BENCHMARK_DIR||'../benchmark';
const sets=process.argv.slice(2);
for(const model of ids.filter(x=>x!=='v1'&&x!=='intl'&&(!process.env.MODEL||x===process.env.MODEL))){
 const m=load(model);
 for(const set of sets){const rows=fs.readFileSync(path.join(dir,'data',set+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);const out=[];let chars=0,oracleTotal=0,oraclePass=0;const t=performance.now();
  for(const {id,text} of rows){const tokens=m.predict(text);if(tokens.join('')!==text)throw Error('non-lossless row '+id);out.push(JSON.stringify({id,tokens}));chars+=text.length}
  fs.mkdirSync('predictions/'+model,{recursive:true});fs.writeFileSync('predictions/'+model+'/'+set+'.jsonl',out.join('\n')+'\n');
  console.log(model,set,rows.length,Math.round(chars/((performance.now()-t)/1000))+' chars/s')
 }
}
