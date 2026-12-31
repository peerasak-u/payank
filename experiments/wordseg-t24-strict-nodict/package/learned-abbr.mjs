// Logistic classifier trained on labeled abbreviation span shapes; no literal-word table.
import fs from 'node:fs';import{candidates,apply}from'./abbr-candidates.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('./abbr-model.json',import.meta.url))),w=cfg.weights[0].map(v=>v[0]),b=cfg.biases[0][0];
export function learnedPost(tokens){const cs=candidates(tokens),prob=cs.map(({x})=>{let z=b;for(let i=0;i<w.length;i++)z+=w[i]*x[i];return 1/(1+Math.exp(-z))});return apply(tokens,cs,prob,.3)}
