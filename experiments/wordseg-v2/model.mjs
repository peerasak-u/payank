import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {tokenize,segments,lattice,boundaryLogits,candidates,runs,legal} from './runtime.mjs';import {tokenize as oldTokenize} from './v1-runtime.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)),read=n=>fs.readFileSync(path.join(root,n));
const t=read('models/frozen.json');export const manifest=JSON.parse(t);
export function verify(){for(const [f,v] of Object.entries(manifest.files)){
 const h=createHash('sha256').update(read(f)).digest('hex');if(h!==v)throw Error('frozen artifact changed: '+f)
}}
const old=new Int8Array(read('models/v1-grammar-32.bin'));
const stats=new Uint8Array(read('models/stats.bin'));const dev=manifest.development;
export const ids=['v1','intl',...dev.results.map(x=>x.id),'span','structured'];
export function load(id){
 if(id==='v1')return {predict:s=>oldTokenize(s,old,'grammar'),id}
 if(id==='intl'){const intl=new Intl.Segmenter('th',{granularity:'word'});return {predict:s=>[...intl.segment(s)].map(x=>x.segment),id}}
 const spanCfg=['span','structured'].includes(id)?dev[id]:null;const r=dev.results.find(x=>x.id===(spanCfg?spanCfg.base:id));if(!r)throw Error('unknown model '+id)
 const model={...r,weights:new Int8Array(read('models/'+r.id+'.bin'))};
 if(spanCfg)Object.assign(model,{spanWeights:new Int8Array(read('models/'+id+'128.bin')),spanScale:spanCfg.scale,prune:spanCfg.prune,lambda:spanCfg.lambda,bias:spanCfg.bias});
 return {id,model,stats,predict:s=>tokenize(s,model,stats),segment:s=>segments(s,model,stats),oracle:s=>{
  const edges=new Set([0,s.length]),rangeMap=[];
  for(const r of runs(s)){
   if(!r.thai){edges.add(r.start);edges.add(r.end);continue}
   const {p,z}=boundaryLogits(r.text,model,stats);const cs=spanCfg?candidates(p,z,model.prune):Array.from({length:r.text.length+1},(_,i)=>i).filter(i=>legal(r.text,i));
   for(const i of cs)edges.add(r.start+i);
   rangeMap.push({start:r.start,end:r.end,candidates:cs.map(i=>i+r.start)})
  }
  return {edges,rangeMap}
 }}
}
