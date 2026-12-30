import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {createModel,createEnsemble} from './runtime.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)),read=p=>fs.readFileSync(path.join(root,p));
export const manifest=JSON.parse(read('models/frozen.json'));
export function verify(){for(const [f,h] of Object.entries(manifest.files))if(createHash('sha256').update(read(f)).digest('hex')!==h)throw Error('frozen file changed '+f)}
export const ids=['char','syllable','ensemble'];
export function load(id){if(!ids.includes(id))throw Error('unknown model');const cfg=JSON.parse(read('models/'+id+'.json'));if(id==='ensemble')return createEnsemble(cfg,load('char'),load('syllable'));return createModel(cfg,read('models/'+id+'.bin'))}
