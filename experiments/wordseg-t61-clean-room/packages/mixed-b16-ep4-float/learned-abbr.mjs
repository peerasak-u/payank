// Shape-only abbreviation neural classifier, trained with punctuation contrasts. No literal-word lookup.
import fs from'node:fs';import{candidates,apply}from'./abbr-candidates.mjs';
const raw=fs.readFileSync(new URL('./abbr-model.bin',import.meta.url)),v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);let at=0;const next=()=>{const x=v.getFloat32(at,true);at+=4;return x};const w=[Array.from({length:80},()=>Array.from({length:16},next)),Array.from({length:16},()=>[next()])],b=[Array.from({length:16},next),[next()]];if(at!==raw.length)throw Error('abbr size');
function prob(x){const h=b[0].slice();for(let i=0;i<x.length;i++)for(let j=0;j<h.length;j++)h[j]+=x[i]*w[0][i][j];let z=b[1][0];for(let j=0;j<h.length;j++)z+=Math.max(0,h[j])*w[1][j][0];return 1/(1+Math.exp(-z))}
export function learnedPost(tokens){const cs=candidates(tokens);return apply(tokens,cs,cs.map(c=>prob(c.x)),.3)}
