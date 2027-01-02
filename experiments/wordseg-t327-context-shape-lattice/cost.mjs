import fs from 'node:fs';import {createModel} from './runtime-adapter.mjs';import {decode} from './lattice.mjs';import {readExpert,forward} from './cnn32.mjs';import {performance} from 'node:perf_hooks';import{brotliCompressSync,constants}from'node:zlib';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8'),fit=JSON.parse(fs.readFileSync('arc-model-aggregate.json')),seeds=fit.seeds;
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),eligible=rows.map((r,i)=>({r,i})).filter(({r})=>![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length).map(r=>r.i);
const sample=Array.from({length:100},(_,i)=>eligible[(i*97+37)%eligible.length]);let n=0,prefix=RN.map(x=>{let z=n;n+=x;return z});if(n!==F.length)throw Error('prefix');
const experts=seeds.map(s=>[0,1,2].map(k=>readExpert(fs.readFileSync('cnn-f'+k+'-s'+s+'-private.bin'))));
const logits=seeds.map(s=>[0,1,2].map(k=>{let b=fs.readFileSync('../T323-neural-capacity/fit'+k+'-s'+s+'-oof-logits-private.f32');return new Float32Array(b.buffer,b.byteOffset,b.length/4)}));
function actual(p,text,base){const z=forward(p,text),egc=new Set([...seg.segment(text)].map(x=>x.index));for(let i=0;i<z.length;i++)if(!egc.has(i)||!Number.isFinite(base[i]))z[i]=NaN;return z;}
let allow=false,pre,currentAudit=false,maxError=0,compared=0,finiteMismatches=0,tokenMismatch=0;
const models=seeds.map((s,si)=>[0,1,2].map(k=>{let f='../T274-width-oof/b18-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;
 const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return [createModel(cfg,w,null),...['shape','context','precomputed'].map((arm,ai)=>createModel(cfg,w,(base,start,text)=>{
 if(!allow)return base;const a=fit.fit[si][k].arms[ai===0?0:1],check=pre?.get(start);let ctx=null;
 if(ai===1){ctx=actual(experts[si][k],text,base);if(currentAudit){if(!check||check.length!==ctx.length)throw Error('audit alignment');for(let t=0;t<ctx.length;t++){const x=ctx[t],y=check[t];if(Number.isFinite(x)!==Number.isFinite(y)){finiteMismatches++;continue;}if(Number.isFinite(x)){compared++;maxError=Math.max(maxError,Math.abs(x-y));}}}}
 if(ai===2)ctx=check;
 const d=decode(base,text,a.weights,a.bias,ctx),alt=new Set(d.cut),orig=new Set(d.baseline);
 for(let i=1;i<base.length;i++){if(!Number.isFinite(base[i]))continue;const was=orig.has(i),now=alt.has(i);if(was!==now)base[i]=cfg.threshold+(now?1:-1)}
 return base;
 }))]}));
currentAudit=true;
for(let si=0;si<seeds.length;si++)for(const i of sample){
 const r=rows[i],k=fold[i];allow=!/[.ฯ]/u.test(r.text);let idx=prefix[i];pre=new Map();
 for(const run of runs(r.text)){if(!run.thai)continue;const z=new Float32Array(run.text.length).fill(NaN);for(const {t}of features(run.text))z[t]=logits[si][k][idx++];pre.set(run.start,z);}
 if(idx-prefix[i]!==RN[i])throw Error('audit coverage');
 const a=models[si][k][2].tokenize(r.text),b=models[si][k][3].tokenize(r.text);if(a.join('')!==r.text||b.join('')!==r.text)throw Error('roundtrip');tokenMismatch+=JSON.stringify(a)!==JSON.stringify(b);
}
currentAudit=false;pre=null;
const speed=[];
function timed(si,arm){const st=performance.now();for(let i of sample){const r=rows[i];allow=!/[.ฯ]/u.test(r.text);models[si][fold[i]][arm].tokenize(r.text)}return performance.now()-st;}
for(let si=0;si<seeds.length;si++){
 for(let i=0;i<3;i++)for(const a of [0,1,2])timed(si,a);const p=[];
 for(let j=0;j<9;j++){let pair=[];for(const a of j%2?[2,1,0]:[0,1,2])pair[a]=timed(si,a);p.push(pair);}
 const med=x=>[...x].sort((x,y)=>x-y)[Math.floor(x.length/2)];
 speed.push({seed:seeds[si],rows:100,reps:p.length,medianMs:p[0].map((_,j)=>med(p.map(q=>q[j]))),pairedShapeRatio:med(p.map(q=>q[1]/q[0])),pairedContextRatio:med(p.map(q=>q[2]/q[0]))});
}
const moduleSizes=Object.fromEntries(['cnn32.mjs','lattice.mjs'].map(f=>[f,brotliCompressSync(fs.readFileSync(f),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length]));
const fixed=JSON.parse(fs.readFileSync('../T323-neural-capacity/capacity-aggregate.json')).B18AndCNN32Components,componentSubtotals=Object.values(fixed).map(v=>v.sumOfComponentsExcludingNeuralRuntimeAndLoader+moduleSizes['cnn32.mjs']+moduleSizes['lattice.mjs']+156);
const q={scope:'Research JS CPU end-to-end int8 stored weights dequantized once, sparse baseline/shape/context direct tokenizer. 100 deterministic own-training strict rows; no user-device or fully integrated package claim.',audit:{compared,maxAbsLogitError:maxError,finiteMismatches,tokenMismatch,rows:sample.length*seeds.length},speed,moduleSizes,coeffBytes:156,estimatedComponentRange:[Math.min(...componentSubtotals),Math.max(...componentSubtotals)]};fs.writeFileSync('cost-aggregate.json',JSON.stringify(q,null,2)+'\n');console.log(q);
