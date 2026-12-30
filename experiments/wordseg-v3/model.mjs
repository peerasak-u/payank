import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
import {tokenize,segments,prepare,featuresScore,runs,legal,decode,gapCandidates} from './runtime.mjs';
import {tokenize as v2tokenize} from './base/runtime.mjs';
import {tokenizeOther} from './base/v1-runtime.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),read=n=>fs.readFileSync(path.join(dir,n));
export const manifest=JSON.parse(read('models/frozen.json'));
export function verify(){for(const [f,h] of Object.entries(manifest.files))if(createHash('sha256').update(read(f)).digest('hex')!==h)throw Error('frozen file changed: '+f)}
const dev=manifest.dev,v2=JSON.parse(read('base/v2-frozen.json')).development.results.find(x=>x.id==='hybrid256');
const base={...v2,weights:new Int8Array(read('base/hybrid256.bin'))},stats=new Uint8Array(read('base/stats.bin'));
export const ids=['v2','intl',...dev.results.map(x=>x.id),'gap'];
export function load(id){
 if(id==='v2')return {id,base,stats,predict:s=>v2tokenize(s,base,stats)};
 if(id==='intl'){const seg=new Intl.Segmenter('th',{granularity:'word'});return {id,predict:s=>[...seg.segment(s)].map(x=>x.segment)}}
 const r=dev.results.find(x=>x.id===(id==='gap'?dev.span.base:id));if(!r)throw Error('unknown model '+id);
 const model={...r,base,weights:new Int8Array(read('models/'+r.id+'.bin'))};
 if(id==='gap')Object.assign(model,{spanWeights:new Int8Array(read('models/gap64.bin')),spanScale:dev.span.scale,lambda:dev.span.lambda,bias:dev.span.bias,prune:dev.span.prune})
 return {id,model,stats,predict:s=>tokenize(s,model,stats),segment:s=>segments(s,model,stats)}
}
// Shared first-pass computation, mathematically identical to running each
// residual independently; benchmark execution only, not inference payload.
export function predictAll(text,models){
 const output=Object.fromEntries(models.map(m=>[m.id,[]]));
 for(const run of runs(text)){
  if(!run.thai){const words=tokenizeOther(run.text);for(const m of models)output[m.id].push(...words);continue}
  const q=prepare(run.text,base,stats,'both');
  for(const obj of models){const m=obj.model,out=new Float32Array(run.text.length+1);
   for(let i=1;i<run.text.length;i++){const f=q.features[i-1];const l=m.mode==='none'?q.bLen[i-1]:m.mode==='left'?q.lLen[i-1]:f.length;out[i]=legal(run.text,i)?q.z[i]+featuresScore(f,m.weights,l)*m.scale-m.threshold:-1e6}
   if(m.spanWeights){output[obj.id].push(...decode({...q,out},m,stats));continue}
   let a=0;for(let i=1;i<run.text.length;i++)if(out[i]>0){output[obj.id].push(run.text.slice(a,i));a=i}output[obj.id].push(run.text.slice(a))
  }
 }
 return output
}
export function oracle(text,obj){
 const b=new Set([0,text.length]);
 for(const run of runs(text)){
  if(!run.thai){b.add(run.start);b.add(run.end);continue}
  const q=prepare(run.text,base,stats,obj.model.mode),m=obj.model,out=new Float32Array(run.text.length+1);
  for(let i=1;i<run.text.length;i++){const f=q.features[i-1];out[i]=legal(run.text,i)?q.z[i]+featuresScore(f,m.weights)*m.scale-m.threshold:-1e6}
  for(const i of gapCandidates({...q,out},m.prune))b.add(run.start+i)
 }
 return b
}
