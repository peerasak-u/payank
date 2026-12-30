import fs from 'node:fs';import {createTokenizer} from './inference.mjs';
const read=n=>fs.readFileSync(new URL(n,import.meta.url)),m=JSON.parse(read('config.json'));
export const {tokenize,segment}=createTokenizer(m,read('base/hybrid256.bin'),read('base/stats.bin'),read('weights.bin'),m.spanN?read('span.bin'):null)
