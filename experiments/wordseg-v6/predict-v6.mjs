import fs from 'node:fs';import {createHash} from 'node:crypto';import {verify} from './model.mjs';import {pathToFileURL} from 'node:url';import path from 'node:path';
const f=verify(),id=f.selection.id,dir='payload/'+id,{tokenize}=await import(pathToFileURL(path.resolve(dir,'node-loader.mjs'))),bytes=Buffer.concat(f.size.files.map(p=>fs.readFileSync(dir+'/'+p)));
if(bytes.byteLength!==f.size.rawBytes||bytes.byteLength>1000000)throw Error('size mismatch');
const stat={id,rawBytes:bytes.byteLength,bundleSha256:createHash('sha256').update(bytes).digest('hex'),sets:{}};
fs.mkdirSync('predictions/'+id,{recursive:true});
for(const set of process.argv.slice(2)){const file='predictions/'+id+'/'+set+'.jsonl',rows=fs.readFileSync('benchmark/data/'+set+'.jsonl','utf8').trim().split('\n').map(JSON.parse),out=[];const t=Date.now();
for(let i=0;i<rows.length;i++){const r=rows[i],tokens=tokenize(r.text);if(tokens.join('')!==r.text)throw Error('nonlossless');out.push(JSON.stringify({id:r.id,tokens}));if(i%2000===0)console.log('V6 exact JS',set,i,rows.length)}
fs.writeFileSync(file,out.join('\n')+'\n');stat.sets[set]={lines:rows.length,seconds:(Date.now()-t)/1000};fs.writeFileSync('models/results-selected-js.json',JSON.stringify(stat,null,2))}
