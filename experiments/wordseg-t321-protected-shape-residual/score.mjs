import fs from 'node:fs';import {createModel as adapt} from './runtime-adapter.mjs';import {createModel as original} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';import {applyShape} from './shape.mjs';import {performance} from 'node:perf_hooks';import {brotliCompressSync,constants} from 'node:zlib';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
const seeds=[6101,7103],groups={},stats=seeds.map(()=>[0,1,2].map(()=>['repeat','new'].map(arm=>({arm,eligible:0,marginsTouched:0,cutAdd:0,cutRemove:0,maxAbsDelta:0,rowsChanged:0})))),zeroParity=seeds.map(()=>[0,0,0]);let statsOn=true;
const models=seeds.map((s,si)=>[0,1,2].map(k=>{let f='../T274-width-oof/b20-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]),z=new Int8Array(2048);
 return [original(cfg,w),adapt(cfg,w,(base,start,text)=>applyShape(base,text,z,1)),...['repeat','new'].map((arm,ai)=>{const b=fs.readFileSync(arm+'-f'+k+'-s'+s+'-weights-private.bin');if(b.length!==2052)throw Error('residual bytes');const scale=b.readFloatLE(0),weights=new Int8Array(b.buffer,b.byteOffset+4,2048);return adapt(cfg,w,(base,start,text)=>{
   if(!statsOn)return applyShape(base,text,weights,scale);
   const before=base.slice(),after=applyShape(base,text,weights,scale),m=stats[si][k][ai];
   for(let t=1;t<before.length;t++){const eligible=Number.isFinite(before[t])&&Math.abs(before[t]+.3)<=.75;m.eligible+=eligible;if(before[t]===after[t])continue;
    if(!eligible||!Number.isFinite(after[t]))throw Error('gate parity');let d=Math.abs(after[t]-before[t]);if(d>.750001)throw Error('clamp');m.maxAbsDelta=Math.max(m.maxAbsDelta,d);m.marginsTouched++;m.cutAdd+=before[t]<=-.3&&after[t]>-.3;m.cutRemove+=before[t]>-.3&&after[t]<=-.3;
   }return after;
  })})]
}));
let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;let q,g,long;
 if(strict){n++;g=spans(r.tokens);long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));q=groups[root[i]]??=seeds.map(()=>[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]])}
 for(let si=0;si<seeds.length;si++){
 const base=models[si][k][0].tokenize(r.text),zero=models[si][k][1].tokenize(r.text);if(base.join('')!==r.text||JSON.stringify(base)!==JSON.stringify(zero))throw Error('zero residual parity');zeroParity[si][k]++;
 for(let arm=0;arm<3;arm++){
   const tok=arm===0?base:models[si][k][arm+1].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');if(arm!==0)stats[si][k][arm-1].rowsChanged+=JSON.stringify(tok)!==JSON.stringify(base);
   if(!strict)continue;
   const ss=spans(tok),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
 }
 }
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('selection-aggregate.json',JSON.stringify({seeds,zeroTokenParity:zeroParity,stats},null,2)+'\n');console.log('strict rows',n,'clusters',Object.keys(groups).length);
statsOn=false;const sample=Array.from({length:100},(_,i)=>(i*97+37)%rows.length),speed=[];
function timed(si,arm){const t=performance.now();for(const i of sample)models[si][fold[i]][arm].tokenize(rows[i].text);return performance.now()-t;}
for(let si=0;si<seeds.length;si++){
 for(let i=0;i<4;i++)for(const a of [0,3])timed(si,a);
 const p=[];for(let j=0;j<15;j++){let pair=[];for(const a of j%2?[3,0]:[0,3])pair[a===0?0:1]=timed(si,a);p.push(pair);}
 const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
 speed.push({seed:seeds[si],sample:100,reps:15,pairMedians:[med(p.map(x=>x[0])),med(p.map(x=>x[1]))],pairedMedianRatio:med(p.map(x=>x[1]/x[0]))});
}
const moduleBytes=brotliCompressSync(fs.readFileSync('shape.mjs'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length;
fs.writeFileSync('speed-aggregate.json',JSON.stringify({scope:'warm own train row sample, original in-process sparse vs quantized shape callback; no device or fully integrated package claim',incrementalModuleBrotliBytes:moduleBytes,coefficientBytes:2052,speed},null,2)+'\n');console.log('speed',speed);
