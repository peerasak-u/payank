import fs from 'node:fs';import {createModel} from './runtime-adapter.mjs';import {decode} from './lattice.mjs';import {performance} from 'node:perf_hooks';import {brotliCompressSync,constants} from 'node:zlib';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){const c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
const fit=JSON.parse(fs.readFileSync('arc-model-aggregate.json')),seeds=fit.seeds,groups={},stats=seeds.map(()=>[0,1,2].map(()=>({arcs:0,runs:0,changedRuns:0,changedRows:0,addedCuts:0,removedCuts:0})));
let allow=false,statsOn=true,rowChanged=false;
const models=seeds.map((s,si)=>[0,1,2].map(k=>{let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]),arm=fit.fit[si][k];return [createModel(cfg,w,null),createModel(cfg,w,(base,start,text)=>{
 if(!allow)return base;const d=decode(base,text,arm.weights,arm.bias),alt=new Set(d.cut),orig=new Set(d.baseline);
 const m=stats[si][k];let add=0,remove=0;for(let i=1;i<base.length;i++){if(!Number.isFinite(base[i]))continue;const was=orig.has(i),now=alt.has(i);if(was!==now){add+=now;remove+=was;base[i]=cfg.threshold+(now?1:-1)}}
 if(statsOn){m.arcs+=d.arcCount;m.runs++;m.addedCuts+=add;m.removedCuts+=remove;m.changedRuns+=+(add+remove>0);}
 rowChanged ||= add+remove>0;return base;
})]}));
let n=0;for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>[[0,0,0,0,0],[0,0,0,0,0]]);
 allow=!/[.ฯ]/u.test(r.text);
 for(let si=0;si<seeds.length;si++)for(let arm=0;arm<2;arm++){
  rowChanged=false;const p=models[si][k][arm].tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');if(rowChanged){if(arm!==1)throw Error('baseline changed');stats[si][k].changedRows++;}
  const ss=spans(p),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
 }
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('selection-aggregate.json',JSON.stringify({seeds,stats},null,2)+'\n');console.log('strict rows',n,'clusters',Object.keys(groups).length);
statsOn=false;
const sample=Array.from({length:100},(_,i)=>(i*97+37)%rows.length),reps=15,speed=[];
function time(si,arm){const t=performance.now();for(let i of sample){const r=rows[i];allow=!/[.ฯ]/u.test(r.text);models[si][fold[i]][arm].tokenize(r.text)}return performance.now()-t;}
for(let si=0;si<seeds.length;si++){
 for(let i=0;i<4;i++)for(let a of [0,1])time(si,a);
 const p=[];for(let j=0;j<reps;j++){let pair=[];for(const a of j%2?[1,0]:[0,1])pair[a]=time(si,a);p.push(pair);}
 const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
 speed.push({seed:seeds[si],sample:100,reps,pairMedians:[med(p.map(x=>x[0])),med(p.map(x=>x[1]))],pairedMedianRatio:med(p.map(x=>x[1]/x[0]))});
}
const moduleBytes=brotliCompressSync(fs.readFileSync('lattice.mjs'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length;
fs.writeFileSync('speed-aggregate.json',JSON.stringify({scope:'warm own train row sample, direct in-process baseline/arc lattice, no device claim',incrementalModuleBrotliBytes:moduleBytes,coefficientBytes:4*(fit.fit[0][0].weights.length+1),speed},null,2)+'\n');console.log('speed',speed);
