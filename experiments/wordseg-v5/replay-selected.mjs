// Full replay of the frozen dev-selected standalone JS bundle. No tuning.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import path from 'node:path';
const frozen=JSON.parse(fs.readFileSync('models/frozen.json')),id=frozen.selection.id,dir='payload/'+id;
const size=JSON.parse(fs.readFileSync('models/sizes.json')).find(s=>s.id===id);
const bytes=Buffer.concat(size.files.map(f=>fs.readFileSync(path.join(dir,f))));
if(bytes.byteLength!==size.rawBytes||bytes.byteLength>1000000)throw Error('bundle size mismatch');
const mod=await import(pathToFileURL(path.resolve(dir,'node-loader.mjs'))),sha=createHash('sha256').update(bytes).digest('hex'),stats={id,rawBytes:size.rawBytes,bundleSHA256:sha,sets:{}};
for(const set of process.argv.slice(2)){
 const rows=fs.readFileSync('bench-cache/'+set+'.rows.jsonl','utf8').trim().split('\n').map(JSON.parse),file='predictions/'+id+'/'+set+'.jsonl',prev=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse),out=[];let changed=0;const start=performance.now();
 for(let i=0;i<rows.length;i++){const r=rows[i],tokens=mod.tokenize(r.text);if(tokens.join('')!==r.text)throw Error('lossless '+set+' '+i);if(prev[i].id!==r.id)throw Error('order');if(JSON.stringify(tokens)!==JSON.stringify(prev[i].tokens))changed++;out.push(JSON.stringify({id:r.id,tokens}));if(i%2000===0)console.log('standalone replay',set,i,rows.length)}
 fs.writeFileSync(file+'.tmp',out.join('\n')+'\n');fs.renameSync(file+'.tmp',file);stats.sets[set]={lines:rows.length,changed,elapsedSeconds:(performance.now()-start)/1000};fs.writeFileSync('models/results-selected-js.json',JSON.stringify(stats,null,2));console.log(set,stats.sets[set]);
}
