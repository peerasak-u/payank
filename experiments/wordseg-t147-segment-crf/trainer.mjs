import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import {pathToFileURL,fileURLToPath} from 'node:url';
const P=path.dirname(fileURLToPath(import.meta.url)),W=path.dirname(P);
const K=8,RIDGE=.02,EPOCHS=32,LR=.08;
const modelDir=path.join(W,'payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2');
const trainFile=path.join(W,'payank-t121-active-growth/clean-train-private.jsonl');
const {createModel}=await import(pathToFileURL(modelDir+'/runtime.mjs'));
const {unpackWeights}=await import(pathToFileURL(modelDir+'/unpack.mjs'));
const {runs}=await import(pathToFileURL(modelDir+'/base/syllable-features.mjs'));
const cfg=JSON.parse(fs.readFileSync(modelDir+'/result.json'));
const model=createModel(cfg,unpackWeights(fs.readFileSync(modelDir+'/weights.rans')));
const lse=(a,b)=>{if(a===-Infinity)return b;if(b===-Infinity)return a;const m=Math.max(a,b);return m+Math.log1p(Math.exp(Math.min(a,b)-m))};
function cuts(a){let p=0,s=new Set;for(const q of a){p+=q.length;s.add(p)}return s}
const train=[],stats={rows:0,runs:0,masked:0,unrepresentable:0,positions:0,empty:0};
const sourceHash=crypto.createHash('sha256');
for await(const b of fs.createReadStream(trainFile))sourceHash.update(b);
for await(const line of readline.createInterface({input:fs.createReadStream(trainFile),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('nontrain');
 if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');
 stats.rows++;const s=cuts(r.tokens),l=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const p of l)if(!s.has(p))throw Error('nesting');
 for(const q of runs(r.text)){if(!q.thai||!q.text.length)continue;
 const z=model.boundary(q.text),u=[0],gold=[0];let count=0,skip=false,illegal=false;
 for(let i=1;i<z.length;i++){if(mask.has(q.start+i))skip=true;
 if(Number.isFinite(z[i])){count++;u.push(z[i]-cfg.threshold);if(s.has(q.start+i))gold.push(count)}
 else if(s.has(q.start+i))illegal=true}
 if(skip){stats.masked++;continue}if(illegal){stats.unrepresentable++;continue}if(!count){stats.empty++;continue}
 u.push(0);gold.push(count+1);const g=new Float64Array(K);let goldUnary=0;for(let j=1;j<gold.length;j++){g[Math.min(K,gold[j]-gold[j-1])-1]++;goldUnary+=u[gold[j]]}
 train.push({u:Float64Array.from(u),g,goldUnary});stats.runs++;stats.positions+=count;
 }}
if(!train.length)throw Error('no training examples');const sha=sourceHash.digest('hex');
function objective(w){let loss=0,grad=new Float64Array(K);
 for(const {u,g,goldUnary} of train){const n=u.length,f=new Float64Array(n),b=new Float64Array(n);let tail=-Infinity;
 for(let j=1;j<n;j++){let v=-Infinity;if(j>=K){tail=lse(tail,f[j-K]);v=tail+w[K-1]}
 for(let i=Math.max(0,j-K+1);i<j;i++)v=lse(v,f[i]+w[j-i-1]);f[j]=v+u[j]}
 const Z=f[n-1];tail=-Infinity;
 for(let i=n-2;i>=0;i--){let v=-Infinity;if(i+K<n){tail=lse(tail,u[i+K]+b[i+K]);v=tail+w[K-1]}
 for(let j=i+1;j<Math.min(n,i+K);j++)v=lse(v,w[j-i-1]+u[j]+b[j]);b[i]=v}
 if(Math.abs(b[0]-Z)>1e-6)throw Error('partition mismatch');
 tail=-Infinity;for(let j=1;j<n;j++){const end=u[j]+b[j]-Z;if(j>=K){tail=lse(tail,f[j-K]);grad[K-1]+=Math.exp(tail+w[K-1]+end)}
 for(let i=Math.max(0,j-K+1);i<j;i++)grad[j-i-1]+=Math.exp(f[i]+w[j-i-1]+end)}
 loss+=Z-goldUnary;for(let k=0;k<K;k++){loss-=g[k]*w[k];grad[k]-=g[k]}
 }
 loss/=stats.positions;for(let k=0;k<K;k++){grad[k]=grad[k]/stats.positions+RIDGE*w[k];loss+=RIDGE*w[k]**2/2}return{loss,grad}}
const w=new Float64Array(K),m=new Float64Array(K),v=new Float64Array(K),start=objective(w).loss;
for(let t=1;t<=EPOCHS;t++){const {grad}=objective(w);for(let k=0;k<K;k++){m[k]=.9*m[k]+.1*grad[k];v[k]=.999*v[k]+.001*grad[k]**2;w[k]-=LR*m[k]/(1-.9**t)/(Math.sqrt(v[k]/(1-.999**t))+1e-8)}}
const rounded=Array.from(w,x=>Number(x.toFixed(4))),after=objective(rounded).loss;
const result={scope:'T121 train-only; frozen T131 sparse 2-bit unary backbone, no fit/held/reserve/official selection. Exact conditional segment likelihood, ridge regularization, 8 length buckets including unrestricted 8+ tail.',base:'T131 zeroSparse ep2',sha,stats,params:{K,RIDGE,EPOCHS,LR},baselineNLLRegularized:start,finalNLLRegularized:after,weights:rounded};
fs.writeFileSync(P+'/train-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result);
