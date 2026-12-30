import fs from 'node:fs';import {createModel} from './runtime.mjs';import {combine} from './variant.mjs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url)),v=JSON.parse(read('config.json')),models=Object.fromEntries(v.parts.map(id=>[id,createModel(JSON.parse(read(id+'.json')),read(id+'.bin'))]));
const b=v.lambda?read('span.bin'):null,table=b?new Int8Array(b.buffer,b.byteOffset,b.byteLength):null;
export const {tokenize,segment}=combine(v,models,table);
