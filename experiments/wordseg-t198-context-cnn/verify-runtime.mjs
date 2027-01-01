import fs from'node:fs';import readline from'node:readline';import path from'node:path';import{pathToFileURL}from'node:url';
const W=path.dirname(process.cwd()),c=W+'/payank-t175-lossless-assets/packages/full-br',u=W+'/payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2';
const{tokenize:base}=await import(pathToFileURL(c+'/runtime.mjs')),{unpackWeights}=await import(pathToFileURL(u+'/unpack.mjs')),cfg=JSON.parse(fs.readFileSync(c+'/result.json')),w=unpackWeights(fs.readFileSync(c+'/weights.rans'));
const models={},stats={};for(const id of ['ungated6101','gated6101','ungated7103','gated7103']){
 const p=process.cwd()+'/packages/'+id,{tokenize,createModel}=await import(pathToFileURL(p+'/runtime.mjs')),z=createModel(cfg,w,JSON.parse(fs.readFileSync(p+'/cnn.json')),fs.readFileSync(p+'/cnn.bin'),true).tokenize;models[id]={tokenize,z};stats[id]={rows:0,zeroExact:0,changedRows:0,addedNonEGC:0}
}
const cuts=a=>{let s=new Set,i=0;for(const x of a){i+=x.length;s.add(i)}return s},g=new Intl.Segmenter('th',{granularity:'grapheme'});
for(const file of ['payank-t121-active-growth/clean-train-private.jsonl','payank-t157-natural-train/train-new-private.jsonl','payank-t164-social-raw/train-new-private.jsonl']){
 for await(const l of readline.createInterface({input:fs.createReadStream(W+'/'+file),crlfDelay:Infinity})){
 if(!l.trim())continue;const r=JSON.parse(l);if(r.partition!=='train')throw Error('nontrain');const b=base(r.text),bc=cuts(b),egc=new Set([...g.segment(r.text)].map(x=>x.index+x.segment.length));
 if(b.join('')!==r.text)throw Error('base loss');
 for(const id of Object.keys(models)){const m=models[id],s=stats[id],z=m.z(r.text),a=m.tokenize(r.text);if(z.join('')!==r.text||a.join('')!==r.text||JSON.stringify(z)!==JSON.stringify(b))throw Error('runtime parity');s.rows++;s.zeroExact++;s.changedRows+=+(JSON.stringify(a)!==JSON.stringify(b));for(const x of cuts(a))if(!bc.has(x)&&!egc.has(x))s.addedNonEGC++}
 }
}
fs.writeFileSync('runtime-parity-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats)
