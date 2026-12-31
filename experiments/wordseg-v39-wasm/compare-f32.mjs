import fs from 'node:fs';
import {tokenize as orig} from '/tmp/payank-speed100/v36/node-loader.mjs';
import {tokenize} from './v39-f32/node-loader.mjs';
const rows=JSON.parse(fs.readFileSync('sentences.json'));
for(const r of rows.slice(0,10)){orig(r);tokenize(r)}
let t=performance.now();const a=rows.map(orig);console.log('orig',performance.now()-t);
t=performance.now();const b=rows.map(tokenize);console.log('wasm',performance.now()-t,'changed',a.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(b[i])).length);
for(let j=0;j<3;j++){t=performance.now();rows.map(tokenize);console.log('wasm repeat',performance.now()-t)}
