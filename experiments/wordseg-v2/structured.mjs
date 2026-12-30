// Optional structured span refinement using *authored training* only.
// The extra trial is selected exclusively on the same independent dev split.
import fs from 'node:fs';import {gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {runs,boundaryLogits,candidates,spanFeatures,featuresScore,tokenize} from './runtime.mjs';
const get=n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const dev=JSON.parse(fs.readFileSync('models/results-dev.json'));
const base=dev.results.find(x=>x.id===dev.span.base),stats=new Uint8Array(fs.readFileSync('models/stats.bin'));
const m={...base,weights:new Int8Array(fs.readFileSync('models/'+base.id+'.bin'))};
const old=new Int8Array(fs.readFileSync('models/span128.bin'));
const w=Float32Array.from(old,t=>t*dev.span.scale),mask=w.length-1;
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}}
const rand=rng(1212),src=[...get('train-v1').filter((_,i)=>i%6===0),...get('train-new').filter((_,i)=>i%2===0)];
function gold(r){let n=0;const b=new Set([0]);for(const t of r.tokens){n+=t.length;b.add(n)}return b}
function update(f,scale){for(const h of f)w[h&mask]+=scale*(h&0x80000000?-1:1)}
let attempted=0,reachable=0,incorrect=0;
for(let e=0;e<2;e++){
 const order=Array.from({length:src.length},(_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=(rand()*(i+1))|0;[order[i],order[j]]=[order[j],order[i]]}
 for(const k of order){const row=src[k],g=gold(row);for(const run of runs(row.text)){
  if(!run.thai)continue;
  const {p,z}=boundaryLogits(run.text,m,stats),c=candidates(p,z,dev.span.prune),S=new Set(c),b=[0];
  for(let i=1;i<run.text.length;i++)if(g.has(i+run.start))b.push(i);b.push(run.text.length);
  attempted++;if(!b.every(i=>S.has(i))||b.some((x,i)=>i&&x-b[i-1]>24))continue;reachable++;
  const G=new Set(b),sc=new Float64Array(c.length).fill(-Infinity),back=new Int32Array(c.length).fill(-1);sc[0]=0;
  for(let j=1;j<c.length;j++)for(let i=j-1;i>=0;i--){
   if(c[j]-c[i]>24&&i<j-1)break;
   const edge=j===c.length-1?0:z[c[j]]+dev.span.bias+(G.has(c[j])?-.3:.3);
   const f=spanFeatures(p,c[i],c[j],stats),v=sc[i]+edge+dev.span.lambda*featuresScore(f,w);
   if(v>sc[j]){sc[j]=v;back[j]=i}
  }
  const pred=[run.text.length];for(let j=c.length-1;j>0;){j=back[j];if(j<0)throw Error('no path');pred.push(c[j])}pred.reverse();
  if(pred.join(',')===b.join(','))continue;incorrect++;
  const P=new Set(pred.slice(1).map((x,i)=>pred[i]+':'+x)),B=new Set(b.slice(1).map((x,i)=>b[i]+':'+x));
  const lr=.003/(1+e);
  for(let i=1;i<b.length;i++)if(!P.has(b[i-1]+':'+b[i]))update(spanFeatures(p,b[i-1],b[i],stats),lr);
  for(let i=1;i<pred.length;i++)if(!B.has(pred[i-1]+':'+pred[i]))update(spanFeatures(p,pred[i-1],pred[i],stats),-lr)
 }}console.log('structured epoch',e+1,{attempted,reachable,incorrect})
}
let max=0;for(const x of w)max=Math.max(max,Math.abs(x));const scale=max/127||1;
const q=Int8Array.from(w,x=>Math.max(-127,Math.min(127,Math.round(x/scale))));
const span={...m,spanWeights:q,spanScale:scale,prune:dev.span.prune};
const orig=get('dev-v1').filter((_,i)=>i%3===0),manual=fs.readFileSync('data/dev-manual.txt','utf8').trim().split('\n').map(l=>({text:l.replaceAll('|',''),tokens:l.split('|')}));
const seen=new Set,newData=[...get('dev-new'),...manual].filter(r=>!seen.has(r.text)&&seen.add(r.text));
function keys(tokens){let i=0;const a=new Set;for(const t of tokens){let s=i;i+=t.length;if(t.trim())a.add(s+':'+i)}return a}
function aggregate(records,predict){let tp=0,fp=0,fn=0,exact=0;for(const r of records){const p=predict(r.text);if(p.join('')!==r.text)throw Error('not lossless');const a=keys(r.tokens),b=keys(p);for(const k of b)a.has(k)?tp++:fp++;for(const k of a)if(!b.has(k))fn++;if(a.size===b.size&&[...a].every(k=>b.has(k)))exact++}return {f1:2*tp/(2*tp+fp+fn),exact:exact/records.length}}
let best=null;
for(const lambda of [.15,.35,.65])for(const bias of [-.25,0,.25]){
 const cfg={...span,lambda,bias},a=aggregate(orig,s=>tokenize(s,cfg,stats)),b=aggregate(newData,s=>tokenize(s,cfg,stats)),f1=(a.f1+b.f1)/2;
 if(!best||f1>best.f1)best={lambda,bias,prune:span.prune,f1,original:a,newData:b};console.log(lambda,bias,f1);
}
const b=Buffer.from(q.buffer);fs.writeFileSync('models/structured128.bin',b);
dev.structured={...best,base:base.id,n:b.length,scale,sha256:createHash('sha256').update(b).digest('hex'),gzipBytes:gzipSync(b).length,trainRuns:attempted,reachableRuns:reachable,updatedRuns:incorrect};
const selected=dev.selected==='span'?dev.span:dev.results.find(r=>r.id===dev.selected);
if(dev.structured.f1>selected.f1)dev.selected='structured';
fs.writeFileSync('models/results-dev.json',JSON.stringify(dev,null,2));console.log('selected',dev.selected,dev.structured);
