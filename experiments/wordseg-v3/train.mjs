import fs from 'node:fs';import {createHash} from 'node:crypto';import {gzipSync} from 'node:zlib';
import {prepare,featuresScore,legal,runs,refine,gapSpanFeatures,decode} from './runtime.mjs';
import {tokenize as baseTokenize} from './base/runtime.mjs';
import {tokenizeOther} from './base/v1-runtime.mjs';
const get=n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const tr=get('train'),dv=get('dev'),stats=new Uint8Array(fs.readFileSync('base/stats.bin'));
const v2=JSON.parse(fs.readFileSync('base/v2-frozen.json')).development.results.find(r=>r.id==='hybrid256');
const base={...v2,weights:new Int8Array(fs.readFileSync('base/hybrid256.bin'))};
const sha=b=>createHash('sha256').update(b).digest('hex');
if(sha(fs.readFileSync('base/hybrid256.bin'))!==v2.sha256)throw Error('V2 changed');
const s=new Set(tr.map(r=>r.text));if(dv.some(r=>s.has(r.text)))throw Error('train/dev overlap');
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}}
function shuffle(a,rnd){for(let i=a.length-1;i>0;i--){const j=(rnd()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}}
function keys(tokens){let off=0;const a=new Set;for(const t of tokens){const s=off;off+=t.length;if(t.trim())a.add(s+':'+off)}return a}
function measure(rows,predict){
 const counts={};
 for(const r of rows){const p=predict(r);if(p.join('')!==r.text)throw Error('nonlossless');const x=keys(r.tokens),y=keys(p),c=counts[r.source]??={tp:0,fp:0,fn:0,exact:0,n:0};c.n++;
  for(const k of y)x.has(k)?c.tp++:c.fp++;for(const k of x)if(!y.has(k))c.fn++;if(x.size===y.size&&[...x].every(k=>y.has(k)))c.exact++;
 }
 const by={};for(const [k,c] of Object.entries(counts))by[k]={f1:2*c.tp/(2*c.tp+c.fp+c.fn),n:c.n,exact:c.exact/c.n};
 return {sources:by,f1:Object.values(by).reduce((a,b)=>a+b.f1,0)/Object.keys(by).length};
}
const original=measure(dv,r=>baseTokenize(r.text,base,stats));
const teacher=new Intl.Segmenter('th',{granularity:'word'});const intl=measure(dv,r=>[...teacher.segment(r.text)].map(x=>x.segment));
console.log('dev baseline',JSON.stringify({original,intl}), 'train',tr.length,'dev',dv.length);
function bounds(r){let i=0;const b=new Set([0]);for(const t of r.tokens){i+=t.length;b.add(i)}return b}
// Cache immutable V2 predictions and every anchor feature once. All ablations
// share exactly the independent training examples and same first-pass logits.
function cache(){
 const xs=[],ys=[],zl=[],bLim=[],lLim=[],ends=[],weights=[];let k=0;
 for(let h=0;h<tr.length;h++){
  const r=tr[h],gold=bounds(r);
  for(const run of runs(r.text)){if(!run.thai)continue;const q=prepare(run.text,base,stats,'both');
   for(let i=1;i<run.text.length;i++){if(!legal(run.text,i))continue;xs.push(Uint32Array.from(q.features[i-1]));ys.push(gold.has(run.start+i)?1:0);zl.push(q.z[i]);bLim.push(q.bLen[i-1]);lLim.push(q.lLen[i-1]);k++}
  }
  ends.push(k);weights.push(r.weight);
  if(h%5000===0)console.log('cache',h,k,Math.round(process.memoryUsage().rss/1e6)+' MB')
 }
 return {xs,ys:Uint8Array.from(ys),zl:Float32Array.from(zl),bLim:Uint16Array.from(bLim),lLim:Uint16Array.from(lLim),ends:Uint32Array.from(ends),weights:Float32Array.from(weights)}
}
function fit(c,n,mode){
 const w=new Float32Array(n),mask=n-1,rnd=rng(72531),order=Array.from({length:c.ends.length},(_,i)=>i);
 for(let epoch=0;epoch<3;epoch++){
  shuffle(order,rnd);const eta=.07/(1+epoch*.6);
  for(const k of order){
   const rate=eta*c.weights[k];
   for(let j=k?c.ends[k-1]:0;j<c.ends[k];j++){
    const f=c.xs[j],l=mode==='none'?c.bLim[j]:mode==='left'?c.lLim[j]:f.length;
    const z=c.zl[j]+featuresScore(f,w,l),g=(c.ys[j]-1/(1+Math.exp(-Math.max(-20,Math.min(20,z)))))*rate;
    for(let h=0;h<l;h++){const a=f[h],i=a&mask;w[i]+=g*(a&0x80000000?-1:1)-rate*.00008*w[i]}
   }
  }
  console.log('epoch',mode,n,epoch+1)
 }
 return w
}
function quant(w){
 let max=0;for(const x of w)max=Math.max(max,Math.abs(x));
 const scale=max/127||1;return {weights:Int8Array.from(w,x=>Math.max(-127,Math.min(127,Math.round(x/scale)))),scale}
}
const cacheDev=dv.map(r=>({r,rs:runs(r.text).map(run=>({run,q:run.thai?prepare(run.text,base,stats,'both'):null}))}));
function tagDev(m,threshold){
 return measure(cacheDev.map(d=>({...d.r,cache:d.rs})),r=>{
  const out=[];
  for(const {run,q} of r.cache){
   if(!q){out.push(...tokenizeOther(run.text));continue}let start=0;
   for(let i=1;i<run.text.length;i++)if(legal(run.text,i)){
    const f=q.features[i-1],l=m.mode==='none'?q.bLen[i-1]:m.mode==='left'?q.lLen[i-1]:f.length;
    if(q.z[i]+featuresScore(f,m.weights,l)*m.scale-threshold>0){out.push(run.text.slice(start,i));start=i}
   }
   out.push(run.text.slice(start))
  }return out
 })
}
let data=cache();console.log('cached',data.xs.length,process.memoryUsage());
const results=[];let bestBi=null,bestBiRec=null;
for(const [id,mode,n] of [['resid128','none',131072],['left128','left',131072],['bi128','both',131072],['bi256','both',262144]]){
 const t=Date.now(),q=quant(fit(data,n,mode)),m={...q,mode,base,threshold:0};let best=null;
 for(const threshold of [-.65,-.3,0,.3,.65]){const d=tagDev(m,threshold);if(!best||d.f1>best.f1)best={...d,threshold}}
 m.threshold=best.threshold;const b=Buffer.from(q.weights.buffer);fs.writeFileSync('models/'+id+'.bin',b);
 const rec={id,mode,n,scale:q.scale,...best,sha256:sha(b),gzip:gzipSync(b).length,ms:Date.now()-t};results.push(rec);
 console.log('trial',JSON.stringify(rec));
 if(mode==='both'&&(!bestBiRec||rec.f1>bestBiRec.f1)){bestBiRec=rec;bestBi=m}
 fs.writeFileSync('models/dev.json',JSON.stringify({original,intl,results,bestBi:bestBiRec?.id??null},null,2))
}
data=null;global.gc?.();
// Candidate-span scoring supplements the learned bidirectional logits.
// Train with matched positive spans, split/merge/shift negatives.
// Dev chooses interpolation; the diagnostic and official benchmark are unseen.
const W=new Float32Array(65536),mask=W.length-1,rnd=rng(6021);
function step(f,y,lr){const z=featuresScore(f,W),g=(y-1/(1+Math.exp(-Math.max(-20,Math.min(20,z)))))*lr;for(const h of f)W[h&mask]+=g*(h&0x80000000?-1:1)}
const sample=tr.filter((r,i)=>r.source==='authored'?i%2===0:i%5===0);
const G=Array.from({length:sample.length},(_,i)=>i);
for(let e=0;e<2;e++){
 shuffle(G,rnd);let count=0;
 for(const idx of G){const r=sample[idx],gold=bounds(r),lr=.035*r.weight/(1+e*.7);
  for(const run of runs(r.text)){if(!run.thai)continue;const q=refine(run.text,bestBi,stats),b=[0];
   for(let i=1;i<run.text.length;i++)if(gold.has(run.start+i))b.push(i);b.push(run.text.length);
   for(let j=1;j<b.length;j++){
    const a=b[j-1],z=b[j];if(!legal(run.text,a)||!legal(run.text,z)||z-a>24)continue;
    step(gapSpanFeatures(q,a,z,stats),1,lr);count++;
    const cand=[];
    if(j+1<b.length&&b[j+1]-a<=24&&legal(run.text,b[j+1]))cand.push([a,b[j+1]]);
    const inside=[];for(let x=a+1;x<z;x++)if(legal(run.text,x))inside.push(x);
    if(inside.length){const t=inside[(rnd()*inside.length)|0];cand.push([a,t],[t,z]);}
    if(z+1<run.text.length&&legal(run.text,z+1)&&z+1-a<=24&&!gold.has(run.start+z+1))cand.push([a,z+1]);
    if(a>0&&legal(run.text,a-1)&&z-a+1<=24&&!gold.has(run.start+a-1))cand.push([a-1,z]);
    shuffle(cand,rnd);for(const [i,k] of cand.slice(0,2))step(gapSpanFeatures(q,i,k,stats),0,lr*.75)
   }
  }
 }
 console.log('span epoch',e+1,count)
}
const sq=quant(W),span={...bestBi,spanWeights:sq.weights,spanScale:sq.scale,prune:-2.5};
const spanDev=dv.map(r=>({r,rs:runs(r.text).map(run=>({run,q:run.thai?refine(run.text,bestBi,stats):null}))}));
let top=null;
for(const lambda of [.12,.25,.5])for(const bias of [-.2,0,.2]){
 const m={...span,lambda,bias};
 const d=measure(spanDev.map(x=>({...x.r,rs:x.rs})),r=>r.rs.flatMap(({run,q})=>q?decode(q,m,stats):tokenizeOther(run.text)));
 if(!top||d.f1>top.f1)top={...d,lambda,bias,prune:-2.5};console.log('span dev',lambda,bias,d.f1)
}
const bytes=Buffer.from(sq.weights.buffer);fs.writeFileSync('models/gap64.bin',bytes);
const spanRec={id:'gap',base:bestBiRec.id,n:bytes.length,scale:sq.scale,...top,sha256:sha(bytes),gzip:gzipSync(bytes).length};
const best=[...results,spanRec].sort((a,b)=>b.f1-a.f1)[0];
fs.writeFileSync('models/dev.json',JSON.stringify({original,intl,results,span:spanRec,bestBi:bestBiRec.id,selected:best.id},null,2));console.log('finished',best.id,JSON.stringify(spanRec));
