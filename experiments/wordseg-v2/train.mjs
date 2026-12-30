import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {runs,boundaryFeatures,featuresScore,legal,tokenize,info,spanFeatures,lattice} from './runtime.mjs';
import {tokenize as oldTokenize} from './v1-runtime.mjs';
const get=n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const stat=new Uint8Array(fs.readFileSync('models/stats.bin'));
const unique=rs=>{const a=new Set;return rs.filter(r=>!a.has(r.text)&&a.add(r.text))};
const tr=unique([...get('train-v1'),...get('train-new')]);
const pseud=unique(get("wiki-pseudo"));
const origDev=get('dev-v1').filter((_,i)=>i%3===0);
const manual=fs.readFileSync('data/dev-manual.txt','utf8').trim().split('\n').map(l=>({text:l.replaceAll('|',''),tokens:l.split('|')}));
const devs=[origDev,unique([...get('dev-new'),...manual])];
const trText=new Set(tr.map(r=>r.text));
const devText=new Set(devs.flat().map(r=>r.text));
const training=[...tr.map(r=>({...r,weight:1})),...pseud.filter(r=>!trText.has(r.text)&&!devText.has(r.text)).map(r=>({...r,weight:.65}))];
if(tr.some(x=>devText.has(x.text)))throw Error('train/dev overlap');
const mkdir='models';fs.mkdirSync(mkdir,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}}
function shuffle(order,rnd){for(let i=order.length-1;i>0;i--){const j=(rnd()*(i+1))|0;[order[i],order[j]]=[order[j],order[i]]}}
function gold(r){let off=0;const set=new Set([0]);for(const t of r.tokens){off+=t.length;set.add(off)}return set}
function cache(records){
 const xs=[],ys=[],limits=[],ends=[],scales=[];let k=0;
 for(const r of records){const g=gold(r);
  for(const run of runs(r.text)){if(!run.thai)continue;const {fs,plain}=boundaryFeatures(run.text,stat);
   for(let i=1;i<run.text.length;i++){if(!legal(run.text,i))continue;xs.push(Uint32Array.from(fs[i-1]));ys.push(g.has(run.start+i)?1:0);limits.push(plain[i-1]);k++}
  }
  ends.push(k);scales.push(r.weight);
 }
 return {xs,ys:Uint8Array.from(ys),limits:Uint16Array.from(limits),ends:Uint32Array.from(ends),scales:Float32Array.from(scales)}
}
function fit(c,n,useStats,hybrid,epochs=3){
 const w=new Float32Array(n),mask=n-1,rnd=rng(8402),order=Array.from({length:hybrid?c.ends.length:tr.length},(_,i)=>i);
 for(let e=0;e<epochs;e++){
  shuffle(order,rnd);const eta=.075/(1+e*.6);
  for(const k of order){
   const rate=eta*c.scales[k];
   for(let j=k?c.ends[k-1]:0;j<c.ends[k];j++){
    const f=c.xs[j],l=useStats?f.length:c.limits[j],z=featuresScore(f,w,l),g=(c.ys[j]-1/(1+Math.exp(-Math.max(-20,Math.min(20,z)))))*rate;
    for(let h=0;h<l;h++){let a=f[h],i=a&mask;w[i]+=g*(a&0x80000000?-1:1)-rate*.00005*w[i]}
   }
  }
  console.log('epoch',e+1,n,useStats,hybrid,Date.now())
 }
 return w
}
function quant(w){let max=0;for(const x of w)max=Math.max(max,Math.abs(x));let scale=max/127||1;return {weights:Int8Array.from(w,x=>Math.max(-127,Math.min(127,Math.round(x/scale)))),scale}}
function keys(tokens){let i=0;const a=new Set;for(const t of tokens){let s=i;i+=t.length;if(t.trim())a.add(s+':'+i)}return a}
function aggregate(records,predict){let tp=0,fp=0,fn=0,exact=0;for(const r of records){const p=predict(r.text);if(p.join('')!==r.text)throw Error('not lossless');const a=keys(r.tokens),b=keys(p);for(const k of b)a.has(k)?tp++:fp++;for(const k of a)if(!b.has(k))fn++;if(a.size===b.size&&[...a].every(k=>b.has(k)))exact++}return {f1:2*tp/(2*tp+fp+fn),exact:exact/records.length}}
const evaluate=predict=>{const [original,newData]=devs.map(rows=>aggregate(rows,predict));return {original,newData,f1:(original.f1+newData.f1)/2}};
const old=new Int8Array(fs.readFileSync('models/v1-grammar-32.bin'));
console.log('dev',devs.map(x=>x.length),'train',tr.length,'total',training.length,'distinct authored vocab',new Set(tr.flatMap(r=>r.tokens)).size);
const base=evaluate(s=>oldTokenize(s,old,'grammar'));
const intl=new Intl.Segmenter('th',{granularity:'word'});
const teacher=evaluate(s=>[...intl.segment(s)].map(x=>x.segment));
console.log('baselines',base,teacher);
const c=cache(training);console.log('cache',c.xs.length,process.memoryUsage());
const results=[];let best=null,bestRec=null;
for(const [id,n,useStats,hybrid] of [['plain128',131072,false,false],['cohesion128',131072,true,false],['hybrid128',131072,true,true],['hybrid256',262144,true,true]]){
 const t=Date.now(),q=quant(fit(c,n,useStats,hybrid)),m={...q,useStats,threshold:0};let top=null;
 for(const threshold of [-.75,-.35,0,.35,.75]) {
  m.threshold=threshold;const d=evaluate(s=>tokenize(s,m,stat));if(!top||d.f1>top.f1)top={...d,threshold};
 }
 m.threshold=top.threshold;const b=Buffer.from(q.weights.buffer);fs.writeFileSync('models/'+id+'.bin',b);
 const rec={id,n,useStats,hybrid,scale:m.scale,...top,sha256:sha(b),gzipBytes:gzipSync(b).length,ms:Date.now()-t};
 results.push(rec);console.log('trial',JSON.stringify(rec));
 if(!bestRec||rec.f1>bestRec.f1){bestRec=rec;best=m}
 fs.writeFileSync('models/results-dev.json',JSON.stringify({base,teacher,results,selectedBoundary:bestRec.id},null,2))
}
console.log('SPAN BASE',bestRec.id);
// Span score training: positive authored and optional pseudo words + negative
// candidates which cross a word boundary, truncate a true word, or shift its edge.
// No benchmark, sealed diagnostics, or test labels are loaded here.
const W=new Float32Array(131072),rnd=rng(7124),mask=W.length-1;
function step(f,y,lr){let z=featuresScore(f,W),g=(y-1/(1+Math.exp(-Math.max(-20,Math.min(20,z)))))*lr;for(const h of f){const j=h&mask;W[j]+=g*(h&0x80000000?-1:1)-lr*.00005*W[j]}}
const spanTrain=bestRec.hybrid?training:training.slice(0,tr.length);
const order=Array.from({length:spanTrain.length},(_,i)=>i);
for(let e=0;e<2;e++){
 shuffle(order,rnd);let count=0;const eta=.045/(1+e*.5);
 for(const k of order){const r=spanTrain[k],g=gold(r),lr=r.weight*eta;
  for(const run of runs(r.text)){if(!run.thai)continue;const s=run.text,p=info(s,best.useStats?stat:null);
   const b=[0];for(let i=1;i<s.length;i++)if(g.has(run.start+i))b.push(i);b.push(s.length);
   const all=new Set(b);
   for(let j=1;j<b.length;j++){
    const start=b[j-1],end=b[j];if(!legal(s,start)||!legal(s,end)||end-start>24)continue;
    step(spanFeatures(p,start,end,best.useStats?stat:null),1,lr);count++;
    const neg=[];
    // Merge two neighbouring true words.
    if(j+1<b.length&&b[j+1]-start<=24&&legal(s,b[j+1]))neg.push([start,b[j+1]]);
    // Split a true word at a plausible syllable/character boundary.
    const inside=[];for(let k=start+1;k<end;k++)if(legal(s,k))inside.push(k);
    if(inside.length){const q=inside[(rnd()*inside.length)|0];neg.push([start,q],[q,end]);}
    // Shift the end or start across the actual boundary.
    if(end+1<s.length&&legal(s,end+1)&&!all.has(end+1)&&end+1-start<=24)neg.push([start,end+1]);
    if(start>0&&legal(s,start-1)&&!all.has(start-1)&&end-start+1<=24)neg.push([start-1,end]);
    shuffle(neg,rnd);for(const [a,b] of neg.slice(0,2))step(spanFeatures(p,a,b,best.useStats?stat:null),0,lr*.75);
   }
  }
 }
 console.log('span epoch',e+1,count)
}
const sq=quant(W);let spanBest=null;
const span={...best,spanWeights:sq.weights,spanScale:sq.scale,prune:-2.5};
for(const lambda of [.15,.35,.65,1])for(const bias of [-.25,0,.25]){
 const m={...span,lambda,bias};const d=evaluate(s=>tokenize(s,m,stat));
 if(!spanBest||spanBest.f1<d.f1)spanBest={lambda,bias,prune:-2.5,...d};
 console.log('span dev',lambda,bias,d.f1)
}
const b=Buffer.from(sq.weights.buffer);fs.writeFileSync('models/span128.bin',b);
const spanRec={...spanBest,sha256:sha(b),scale:sq.scale,base:bestRec.id,n:b.length,gzipBytes:gzipSync(b).length}
console.log('SPAN',spanRec);
fs.writeFileSync('models/results-dev.json',JSON.stringify({base,teacher,results,selectedBoundary:bestRec.id,span:spanRec,selected:spanRec.f1>bestRec.f1?'span':bestRec.id},null,2))
