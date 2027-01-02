import fs from 'node:fs';import {performance} from 'node:perf_hooks';
import {createModel} from './runtime-adapter.mjs';import {candidates,select} from './router-core.mjs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const fit=JSON.parse(fs.readFileSync('router-aggregate.json')),seed=6101;
const models=[0,1,2].map(k=>{const f='../T274-width-oof/b18-f'+k+'-s'+seed+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))});
const logits=[0,1,2].map(k=>{const b=fs.readFileSync('../T323-neural-capacity/fit'+k+'-s'+seed+'-oof-logits-private.f32');return new Float32Array(b.buffer,b.byteOffset,b.length/4)});
const sample=[];let idx=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];
 if(/[.ฯ]/u.test(r.text)||[...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){idx+=RN[i];continue;}
 const start=idx;
 for(const run of runs(r.text)){
  if(!run.thai)continue;
  const ctx=new Float32Array(run.text.length).fill(NaN);
  for(const {t} of features(run.text)){if(F[idx]!==k)throw Error('fold');ctx[t]=logits[k][idx++];}
  if(sample.length<100&&run.text.length>=10)sample.push({base:models[k].boundary(run.text),ctx,text:run.text,w:fit.fit[0][k].weights,k});
 }
 if(idx-start!==RN[i])throw Error('coverage');
 if(sample.length===100)break;
}
if(sample.length!==100)throw Error('sample mismatch');
const one=()=>{let n=0,m=0;for(const a of sample){const cc=candidates(a.base,a.ctx,a.text);n+=cc.length;m+=select(cc,a.w).length;}return [n,m]};
for(let i=0;i<10;i++)one();
const ms=[];let counts;
for(let rep=0;rep<20;rep++){const t=performance.now();counts=one();ms.push(performance.now()-t);}
ms.sort((a,b)=>a-b);
const result={scope:'Router candidate+selection overhead only on 100 fixed own-source held Thai runs, seed6101. Margins precomputed, all other tokenizer and CNN work excluded; not end-to-end latency. CNN still must run to know disagreement.',sample:sample.length,utf16Units:sample.reduce((n,a)=>n+a.text.length,0),candidateCount:counts[0],selectedCount:counts[1],medianRouterMs100Runs:(ms[9]+ms[10])/2,p90RouterMs100Runs:ms[17],routerSourceBytes:fs.statSync('router-core.mjs').size,coefficientBytes:40,allMs100Runs:ms};
fs.writeFileSync('router-cost-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result);
