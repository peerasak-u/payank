import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {runs,rowFeatures,score,tokenize} from './runtime.mjs';
const get=n=>fs.readFileSync(new URL(n+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const tr=get('train'),dv=get('dev');
const modes=['char','syllable','grammar','lex'];
const sizes=[16384,32768,65536];
const freq=new Map();
for(const r of tr)for(const t of r.tokens)if(t.length>=2&&/^[ก-ฮะ-ฺเ-๎]+$/u.test(t))freq.set(t,(freq.get(t)||0)+1);
const words=[...freq].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,256).map(x=>x[0]);
const lex=new Set(words);fs.mkdirSync(new URL('models/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('models/lex.json',import.meta.url),JSON.stringify(words));
function keys(tokens){let i=0;let a=new Set();for(const t of tokens){const start=i;i+=t.length;if(t.trim())a.add(start+':'+i)}return a}
function bf(tokens){let i=0;const a=new Set();for(const t of tokens){i+=t.length;if(t.trim())a.add(i)}return a}
function aggregate(records,predict){let tp=0,fp=0,fn=0,bt=0,bp=0,bn=0,exact=0;for(const r of records){const pred=predict(r.text);if(pred.join('')!==r.text)throw Error('non-lossless');const a=keys(r.tokens),b=keys(pred);for(const k of b)a.has(k)?tp++:fp++;for(const k of a)if(!b.has(k))fn++;const x=bf(r.tokens),y=bf(pred);for(const k of y)x.has(k)?bt++:bp++;for(const k of x)if(!y.has(k))bn++;if(a.size===b.size&&[...a].every(k=>b.has(k)))exact++}return {f1:2*tp/(2*tp+fp+fn),boundaryF1:2*bt/(2*bt+bp+bn),exact:exact/records.length}}
function cache(records,mode){const xs=[],ys=[],ends=[];let n=0;for(const r of records){let s=0;const bounds=new Set();for(const t of r.tokens){s+=t.length;bounds.add(s)}
 for(const run of runs(r.text))if(run.thai){const f=rowFeatures(run.text,mode,mode==='lex'?lex:null);for(let j=0;j<f.length;j++){xs.push(Uint32Array.from(f[j]));ys.push(bounds.has(run.start+j+1)?1:0);n++}}
 ends.push(n)
 }return {xs,ys:Uint8Array.from(ys),ends}}
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}}
function fit(data,n,epochs=3){
 const w=new Float32Array(n),mask=n-1;let rnd=rng(361),order=Array.from({length:data.ends.length},(_,i)=>i);
 for(let e=0;e<epochs;e++){for(let i=order.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 const rate=.08/(1+e*.5);
 for(const k of order){for(let j=k?data.ends[k-1]:0;j<data.ends[k];j++){const f=data.xs[j];let z=score(f,w);let g=(data.ys[j]-1/(1+Math.exp(-Math.max(-20,Math.min(20,z)))))*rate;
 for(const h of f){let i=h&mask;w[i]+=g*(h&0x80000000?-1:1)-rate*.00005*w[i]}}}}
 return w
}
function quantize(w){let max=0;for(const x of w)max=Math.max(max,Math.abs(x));const scale=max/127||1;const q=Int8Array.from(w,x=>Math.max(-127,Math.min(127,Math.round(x/scale))));return {q,scale}}
const meta=[];
for(const mode of modes){
 console.log('Caching',mode);const c=cache(tr,mode);console.log('Rows',c.xs.length);
 for(const n of sizes){
  const t=Date.now();const w=fit(c,n);const {q,scale}=quantize(w);let best=null;
  // Select threshold only on independently generated development data.
  for(const offset of [-1,-.5,0,.5,1]){const threshold=Math.round(offset/scale);const m=aggregate(dv,s=>tokenize(s,q,mode,threshold,mode==='lex'?lex:null));if(!best||m.f1>best.f1)best={...m,threshold}}
  const id=mode+'-'+n/1024;const b=Buffer.from(q.buffer);fs.writeFileSync(new URL('models/'+id+'.bin',import.meta.url),b);
  const rec={id,mode,bytes:n,gzipBytes:gzipSync(b).length,scale,...best,trainingMs:Date.now()-t,sha256:createHash('sha256').update(b).digest('hex')};meta.push(rec);console.log(JSON.stringify(rec));
  fs.writeFileSync(new URL('models/results-dev.json',import.meta.url),JSON.stringify(meta,null,2));
 }
 global.gc?.();
}
console.log('FINISHED',meta.sort((a,b)=>b.f1-a.f1)[0]);
