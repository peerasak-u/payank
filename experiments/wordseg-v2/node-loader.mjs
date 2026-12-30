// Node convenience entry point for the minimal payload.
import fs from 'node:fs';
import {createTokenizer} from './inference.mjs';
const read=n=>fs.readFileSync(new URL(n,import.meta.url));
const meta=JSON.parse(read('config.json'));
export const {tokenize,segment}=createTokenizer(meta,read('weights.bin'),meta.useStats?read('stats.bin'):null,meta.spanN?read('span.bin'):null)
