import fs from 'node:fs';import {createModel} from './runtime.mjs';import {combine} from './variant.mjs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url)),v=JSON.parse(read('config.json')),models=Object.fromEntries(v.parts.map(id=>[id,createModel(JSON.parse(read(id+'.json')),read(id+'.bin'))]));
const b=v.lambda?read('span.bin'):null,table=b?new Int8Array(b.buffer,b.byteOffset,b.byteLength):null;
let hybrid=null;if(v.kind==='hybrid'){const {createHybrid}=await import('./hybrid-v3/q4.mjs'),cfg=JSON.parse(read('hybrid-v3/config.json'));hybrid=createHybrid(cfg,Object.fromEntries(Object.keys(cfg.arrays).map(k=>[k,read('hybrid-v3/'+k+'.q4')])))}
let lex=null;if(v.lexWeight){const {createLex}=await import('./lex/lookup.mjs');lex=createLex(read('lex/words.bloom'))}
export const {tokenize,segment}=combine(v,models,table,hybrid,lex);
