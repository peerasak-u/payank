import fs from 'node:fs';import {createModel} from './runtime.mjs';import {runs,tokenizeOther} from './features.mjs';import {decode} from './context.mjs';
const r=f=>fs.readFileSync(new URL(f,import.meta.url)),v=JSON.parse(r('config.json')),m=createModel(JSON.parse(r('dilated.json')),r('dilated.bin'));
let w=null,scale=0,count=null;if(v.lambda){const b=r('context.bin');w=new Int8Array(b.buffer,b.byteOffset,b.byteLength);scale=JSON.parse(r('context-meta.json')).scale}if(v.mu){const b=r('span.bin');count=new Int8Array(b.buffer,b.byteOffset,b.byteLength)}
export function tokenize(text){const out=[];for(const r of runs(text))out.push(...(r.thai?decode(r.text,m.logits(r.text),w,scale,count,v):tokenizeOther(r.text)));return out}
export function segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return{text,start,end}})}
