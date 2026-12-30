import fs from 'node:fs';import {N,MAXSPAN,QUANT,hashes} from './prior.mjs';import {runs,legal} from './features.mjs';
const pos=new Float32Array(2*N),neg=new Float32Array(2*N),data=fs.readFileSync('data/train.jsonl','utf8').trim().split('\n').map(JSON.parse),m=JSON.parse(fs.readFileSync('data/lineage.json')).V16?.multiplier||JSON.parse(fs.readFileSync('data/v16-lineage.json')).V16.multiplier;
let count=0;for(const r of data){let i=0;const gold=new Map();for(const t of r.tokens){gold.set(i,i+t.length);i+=t.length}
 const w=r.weight*m[r.source];for(const run of runs(r.text))if(run.thai){const s=run.text;for(let i=0;i<s.length;i++)if(legal(s,i))for(const [j,a,b] of hashes(s,i,Math.min(s.length,i+MAXSPAN)))if(legal(s,j)){const yes=gold.get(i+run.start)===j+run.start,u=yes?pos:neg;u[a&(N-1)]+=w*(a>>>31?-1:1);u[N+(b&(N-1))]+=w*(b>>>31?-1:1)}}
 if(count++%25000===0)console.log('V21 train prior',count,data.length);
}
const out=new Int8Array(2*N);for(let i=0;i<out.length;i++){const p=pos[i],n=neg[i],sc=Math.sign(p)*Math.log1p(Math.abs(p))-.35*Math.sign(n)*Math.log1p(Math.abs(n));out[i]=Math.max(-127,Math.min(127,Math.round(sc*QUANT)))}
fs.writeFileSync('models/prior.bin',Buffer.from(out.buffer));console.log('V21 span prior trained',out.length)
