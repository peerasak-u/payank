// Verification-only orchestrator. Same frozen package; independent rows in workers.
// No model, threshold, or test labels are changed. Only final aggregate scores are publishable.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const sha=b=>createHash('sha256').update(b).digest('hex');
if(!isMainThread){
 const m=await import(pathToFileURL(workerData.loader));const out=[];
 for(let i=0;i<workerData.rows.length;i++){const r=workerData.rows[i],tokens=m.tokenize(r.text);if(tokens.join('')!==r.text)throw Error('standalone not lossless');out.push({id:r.id,tokens});if(i%1000===0)parentPort.postMessage({progress:i,total:workerData.rows.length})}
 parentPort.postMessage({result:out});parentPort.close();
}else{
 const dir=path.resolve(process.argv[2]||'.'),workers=Math.max(1,Math.min(8,Number(process.argv[3]||2))),sets=process.argv.slice(4);
 if(!sets.length)throw Error('explicit benchmark set names required');
 const f=JSON.parse(fs.readFileSync(dir+'/models/frozen.json')),id=process.env.PAYANK_FROZEN_VARIANT||f.selection.id;if(!f.variants.some(v=>v.id===id))throw Error('not a predeclared frozen control');
 const {verify}=await import(pathToFileURL(dir+'/model.mjs'));verify();
 const size=f.size||JSON.parse(fs.readFileSync(dir+'/models/sizes.json')).find(x=>x.id===id);
 const payload=dir+'/payload/'+id,bytes=Buffer.concat(size.files.map(p=>fs.readFileSync(payload+'/'+p)));if(bytes.length!==size.rawBytes||bytes.length>1000000)throw Error('bad frozen raw size');
 const bundle=sha(bytes),statfile=dir+'/models/results-'+id+'-js.json';let stat={id,rawBytes:bytes.length,bundleSha256:bundle,sets:{}};
 if(fs.existsSync(statfile)){const prior=JSON.parse(fs.readFileSync(statfile));if(prior.id===id&&(prior.bundleSha256||prior.bundleSHA256)===bundle&&prior.rawBytes===bytes.length)stat={...stat,sets:prior.sets||{}}}
 const check=JSON.parse(fs.readFileSync(dir+'/benchmark/checksums.json'));fs.mkdirSync(dir+'/predictions/'+id,{recursive:true});
 for(const set of sets){
  const inp=dir+'/benchmark/data/'+set+'.jsonl';if(sha(fs.readFileSync(inp))!==check[set+'.jsonl'])throw Error('benchmark snapshot mismatch '+set);
  const rows=fs.readFileSync(inp,'utf8').trim().split('\n').map(JSON.parse),outpath=dir+'/predictions/'+id+'/'+set+'.jsonl';
  // Reuse only a completed set with matching bundle identity, row IDs and lossless text.
  if(stat.sets[set]?.lines===rows.length&&fs.existsSync(outpath)){
   const raw=fs.readFileSync(outpath),pred=raw.toString().trim().split('\n').map(JSON.parse);
   if(pred.length===rows.length&&pred.every((r,i)=>r.id===rows[i].id&&r.tokens.join('')===rows[i].text)&&(!stat.sets[set].predictionSha256||stat.sets[set].predictionSha256===sha(raw))){stat.sets[set].predictionSha256=sha(raw);console.log('verified prior exact set',set,rows.length);continue}
  }
  const start=Date.now(),n=Math.min(workers,rows.length),jobs=[];
  for(let j=0;j<n;j++){const a=Math.floor(j*rows.length/n),b=Math.floor((j+1)*rows.length/n),rowsPart=rows.slice(a,b);
   jobs.push(new Promise((resolve,reject)=>{const w=new Worker(new URL(import.meta.url),{workerData:{loader:payload+'/node-loader.mjs',rows:rowsPart}});let got=false;w.on('message',m=>{if(m.result){got=true;resolve(m.result)}else console.log('exact JS',set,j,m.progress,'/',m.total)});w.on('error',reject);w.on('exit',c=>{if(c!==0||!got)reject(Error('worker failed '+set+' '+j+' '+c))})}))
  }
  const pred=(await Promise.all(jobs)).flat();if(pred.length!==rows.length||!pred.every((r,i)=>r.id===rows[i].id&&r.tokens.join('')===rows[i].text))throw Error('predictions not aligned '+set);
  const raw=Buffer.from(pred.map(p=>JSON.stringify(p)).join('\n')+'\n');fs.writeFileSync(outpath+'.tmp',raw);fs.renameSync(outpath+'.tmp',outpath);
  stat.sets[set]={lines:rows.length,seconds:(Date.now()-start)/1000,workers:n,predictionSha256:sha(raw)};fs.writeFileSync(statfile+'.tmp',JSON.stringify(stat,null,2));fs.renameSync(statfile+'.tmp',statfile);console.log(set,stat.sets[set]);
 }
 fs.writeFileSync(statfile,JSON.stringify(stat,null,2));
}
