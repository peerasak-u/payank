import fs from 'node:fs';import path from 'node:path';import {load,ids,verify,predictAll} from './model.mjs';
verify();const dir=process.env.BENCHMARK_DIR||'benchmark',models=ids.filter(x=>x!=='v2'&&x!=='intl').map(load);
for(const set of process.argv.slice(2)){
 const rows=fs.readFileSync(path.join(dir,'data',set+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 const lines=Object.fromEntries(models.map(m=>[m.id,[]]));let chars=0,at=performance.now();
 for(const {id,text} of rows){const p=predictAll(text,models);for(const m of models){const tokens=p[m.id];if(tokens.join('')!==text)throw Error('not lossless '+set+':'+id);lines[m.id].push(JSON.stringify({id,tokens}))}chars+=text.length;}
 for(const m of models){fs.mkdirSync('predictions/'+m.id,{recursive:true});fs.writeFileSync('predictions/'+m.id+'/'+set+'.jsonl',lines[m.id].join('\n')+'\n')}
 console.log(set,rows.length,Math.round(chars/((performance.now()-at)/1000))+' input chars/s (shared across '+models.length+' models)');
}
