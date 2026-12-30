// Independent training only: deterministic positive/near-edge negative spans.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {runs,legal} from './features.mjs';import {candidates} from './span.mjs';import {contextOf,feats,rawScore,N} from './context.mjs';
const rows=fs.readFileSync('data/train.jsonl','utf8').trim().split('\n').map(JSON.parse),w=new Float32Array(N);
let seed=727071;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let pos=0,neg=0;const losses=[];
function update(f,y,weight,eta){const z=rawScore(w,f),p=1/(1+Math.exp(-z)),d=eta*weight*(y-p)/Math.sqrt(f.length);
 for(const x of f){const i=x&(N-1),sg=x>>>31?-1:1;w[i]=Math.max(-6,Math.min(6,w[i]*(1-.00001)+d*sg))}
 if(y)pos++;else neg++;return -(y*Math.log(Math.max(p,1e-7))+(1-y)*Math.log(Math.max(1-p,1e-7)));
}
const hashPairs=(s,i,j)=>{for(const [k,a,b] of candidates(s,i)){if(k===j)return [a,b];if(k>j)break}return null};
for(let epoch=0;epoch<2;epoch++){
 const idx=Array.from({length:rows.length},(_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
 let total=0,count=0;
 for(let rnum=0;rnum<idx.length;rnum++){
  const row=rows[idx[rnum]],gold=new Set([0]);let p=0;for(const t of row.tokens){p+=t.length;gold.add(p)}
  for(const r of runs(row.text))if(r.thai&&r.text.length>1){
   const s=r.text,c=contextOf(s),b=[0];for(let i=1;i<s.length;i++)if(gold.has(r.start+i)&&legal(s,i))b.push(i);b.push(s.length);
   const truth=new Set(b.slice(1).map((j,k)=>b[k]+':'+j)),seen=new Set();
   const add=(i,j,y)=>{if(i<0||j>s.length||j-i<1||j-i>24||seen.has(i+':'+j)||(!y&&truth.has(i+':'+j)))return;const hb=hashPairs(s,i,j);if(!hb)return;seen.add(i+':'+j);total+=update(feats(c,i,j,...hb),y,row.weight??1,(epoch===0?.045:.025)*(y?1:0.6));count++}
   for(let k=0;k<b.length-1;k++){
    const i=b[k],j=b[k+1];add(i,j,1);
    if(k+2<b.length)add(i,b[k+2],0);
    const inner=[];for(let p=i+1;p<j;p++)if(legal(s,p))inner.push(p);
    if(inner.length){const q=inner[Math.floor(rand()*inner.length)];add(i,q,0);add(q,j,0)}
    // Shift one edge to an adjacent legal candidate as a hard negative.
    let q=j+1;while(q<s.length&&!legal(s,q))q++;if(q<=s.length)add(i,q,0);
    q=i-1;while(q>0&&!legal(s,q))q--;if(q>=0)add(q,j,0)
   }
  }
  if(rnum%25000===0)console.log('context train',epoch+1,rnum,rows.length);
 }
 losses.push({epoch:epoch+1,loss:total/count,count});console.log('context train epoch',losses.at(-1));
}
let max=0;for(const x of w)max=Math.max(max,Math.abs(x));const scale=max/127||1,q=Int8Array.from(w,x=>Math.max(-127,Math.min(127,Math.round(x/scale))));
fs.writeFileSync('models/context.bin',Buffer.from(q.buffer));
fs.writeFileSync('models/context-meta.json',JSON.stringify({N,scale,bytes:q.byteLength,sha256:createHash('sha256').update(q).digest('hex'),positive:pos,negative:neg,losses,source:'same independent V6 training corpus, deterministic positive/near-edge negatives; no official benchmark data'},null,2));
