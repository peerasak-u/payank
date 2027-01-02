// Root-fixed T342 rounded fold0 native stage; imported only after sealed review freeze.
// Return immediately at exact original pre-T25 token array. This bypasses every
// learned abbreviation proposal/probability/final-token step. Native Thai word-cut
// arithmetic inside this stage is intrinsically required; no logits exposed.
import fs from'node:fs';import{pathToFileURL}from'node:url';import path from'node:path';
const dir='../T342-seed-soup/runtime-rounded/',source=fs.readFileSync(dir+'runtime.mjs','utf8');
const anchor='return/[.ฯ]/u.test(t)?function(e){';
if(source.split(anchor).length!==2)throw Error('unexpected native pretoken anchor');
const src=source.replace(anchor,'return r;'+anchor).replaceAll('import.meta.url',JSON.stringify(pathToFileURL(path.resolve(dir+'runtime.mjs')).href));
const mod=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const p='../T342-seed-soup/rounded-new-f0',raw=fs.readFileSync(p+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(p+'-config.json'));
const model=mod.createModel(cfg,new Int8Array(raw.buffer,raw.byteOffset,raw.length));
export function pretoken(text){const out=model.tokenize(text);if(out.join('')!==text)throw Error('native pretoken surface');return out.slice()}
