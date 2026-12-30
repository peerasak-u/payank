// Post-freeze only: create exact model input features for efficient batched
// quantized-reference CPU inference. No gold boundaries loaded.
import fs from 'node:fs';import path from 'node:path';import {verify} from './model.mjs';import {featureMatrix,windows,runs,FEATURES} from './features.mjs';
verify();const dir=process.env.BENCHMARK_DIR||'benchmark';fs.mkdirSync('bench-cache',{recursive:true});
for(const set of process.argv.slice(2)){
 const rows=fs.readFileSync(path.join(dir,'data',set+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 const f=fs.openSync('bench-cache/'+set+'.x.bin','w'),j=fs.openSync('bench-cache/'+set+'.index.jsonl','w'),q=fs.openSync('bench-cache/'+set+'.rows.jsonl','w');
 let off=0,count=0;
 for(const {id,text} of rows){const rs=[];
  for(const r of runs(text)){
   if(!r.thai||r.text.length<2){rs.push({text:r.text,thai:r.thai,windows:[]});continue}
   const x=featureMatrix(r.text,true),ws=[];
   for(const w of windows(r.text.length)){
    const l=w.end-w.start,b=x.subarray(w.start*FEATURES,w.end*FEATURES);
    fs.writeSync(f,Buffer.from(b.buffer,b.byteOffset,b.byteLength));
    const rec={offset:off,length:l,...w};fs.writeSync(j,JSON.stringify(rec)+'\n');ws.push(rec);off+=l;count++
   }rs.push({text:r.text,thai:true,windows:ws});
  }fs.writeSync(q,JSON.stringify({id,text,runs:rs})+'\n')
 }
 for(const h of [f,j,q])fs.closeSync(h);console.log(set,rows.length,count,'model windows',off,'char instances')
}
