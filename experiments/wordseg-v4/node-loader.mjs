import fs from 'node:fs';import {createModel,createEnsemble} from './runtime.mjs';
const read=n=>fs.readFileSync(new URL(n,import.meta.url));
const cfg=JSON.parse(read('config.json'));const m=cfg.id==='ensemble'?createEnsemble(cfg,...['char','syllable'].map(id=>createModel(JSON.parse(read(id+'.json')),read(id+'.bin')))):createModel(cfg,read('weights.bin'));
export const {tokenize,segment,logits}=m
