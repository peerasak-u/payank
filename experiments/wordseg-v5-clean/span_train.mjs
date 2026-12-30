// Learns log odds from independent training data only; no external dictionary,
// no benchmark. Count-min estimates with two hash functions reduce collisions.
import fs from 'node:fs';import {N,MAXSPAN,candidates,QUANT} from './span.mjs';import {runs,legal} from './features.mjs';
const pos=new Float32Array(2*N),neg=new Float32Array(2*N),lp=new Float64Array(MAXSPAN+1),ln=new Float64Array(MAXSPAN+1);
const train=fs.readFileSync('data/train.jsonl','utf8').trim().split('\n').map(JSON.parse);
// Train only; source weights match boundary model. Use exact gold token spans.
for(let k=0;k<train.length;k++){const r=train[k];let i=0;const g=new Map();for(const t of r.tokens){g.set(i,i+t.length);i+=t.length}
 const w=r.weight;
 for(const run of runs(r.text))if(run.thai){const s=run.text;for(let i=0;i<s.length;i++)if(legal(s,i))for(const [j,a,b] of candidates(s,i)){
  const yes=g.get(i+run.start)===j+run.start,u=yes?pos:neg;const ia=a&(N-1),ib=N+(b&(N-1));u[ia]+=w*(a>>>31?-1:1);u[ib]+=w*(b>>>31?-1:1);(yes?lp:ln)[j-i]+=w;
 }}
 if(k%25000===0)console.log('span',k,train.length);
}
// Since sign hashing cancels competing spans, preserve signed positive-direction
// log ratios; regularize small counts to zero. Negative surprises penalize
// mistaking a frequent substring for a word; collisions add noisy soft evidence.
const out=new Int8Array(2*N);
for(let i=0;i<out.length;i++){
 const p=pos[i],n=neg[i];const sc=Math.sign(p)*Math.log1p(Math.abs(p))-.35*Math.sign(n)*Math.log1p(Math.abs(n));out[i]=Math.max(-127,Math.min(127,Math.round(sc*QUANT)));
}
fs.writeFileSync('models/span.bin',Buffer.from(out.buffer));fs.writeFileSync('models/span-training.json',JSON.stringify({size:out.length,rows:train.length,positive:Array.from(lp),negative:Array.from(ln),formula:'signed log1p(pos)-.35 signed log1p(neg), average two hashes; saturation at 127; λ selected exclusively on dev'},null,2));
console.log('span done',out.length)
