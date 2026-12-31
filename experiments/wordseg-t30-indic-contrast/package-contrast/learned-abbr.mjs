// Shape-only abbreviation neural classifier, trained with punctuation contrasts. No literal-word lookup.
import fs from'node:fs';import{candidates,apply}from'./abbr-candidates.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('./abbr-model.json',import.meta.url))),w=cfg.weights,b=cfg.biases;
function prob(x){const h=b[0].slice();for(let i=0;i<x.length;i++)for(let j=0;j<h.length;j++)h[j]+=x[i]*w[0][i][j];let z=b[1][0];for(let j=0;j<h.length;j++)z+=Math.max(0,h[j])*w[1][j][0];return 1/(1+Math.exp(-z))}
export function learnedPost(tokens){const cs=candidates(tokens);return apply(tokens,cs,cs.map(c=>prob(c.x)),.3)}
