import fs from 'node:fs';import path from 'node:path';import {load,ids,verify} from './model.mjs';import {predictAll} from './runtime.mjs';
verify();const dir=process.env.BENCHMARK_DIR||'benchmark',a=load('char'),b=load('syllable'),c=load('ensemble');
for(const set of process.argv.slice(2)){
 const lines=fs.readFileSync(path.join(dir,'data',set+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse),out=Object.fromEntries(ids.map(i=>[i,[]]));let chars=0,t=performance.now();
 for(const {id,text} of lines){const all=predictAll(text,a,b,c.cfg);for(const k of ids){const p=all[k];if(p.join('')!==text)throw Error('not lossless '+id);out[k].push(JSON.stringify({id,tokens:p}))}chars+=text.length}
 for(const k of ids){fs.mkdirSync('predictions/'+k,{recursive:true});fs.writeFileSync('predictions/'+k+'/'+set+'.jsonl',out[k].join('\n')+'\n')}
 console.log(set,lines.length,Math.round(chars/((performance.now()-t)/1000))+' input chars/s across three actual JS variants')
}
