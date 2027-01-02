import fs from'node:fs';import{performance}from'node:perf_hooks';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';import{units}from '../T398-type-pooling-design/unit-features.mjs';import{route}from './route.mjs';
const D='../T342-seed-soup/rounded-new-f0',raw=fs.readFileSync(D+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(D+'-config.json')),m=createModel(cfg,new Int8Array(raw.buffer,raw.byteOffset,raw.length)),B=await import('../T342-seed-soup/packages/rounded-new-f0/runtime.mjs'),P=await import('./package/runtime.mjs'),Q=await import('./plain/runtime.mjs');
const asset=fs.readFileSync('synthetic-heads-private.bin');if(!asset.equals(fs.readFileSync('package/semantic-heads.bin')))throw Error('asset');
const heads=[0,1,2].map(i=>({w:new Int8Array(asset.buffer,asset.byteOffset+1032*i,1024),scale:asset.readFloatLE(1032*i+1024),bias:asset.readFloatLE(1032*i+1028)}));
if(heads.some(g=>g.w.some(x=>x===0)))throw Error('zero synthetic head');
const text='ก.ข. ตัวอย่าง',pre=['ก','.','ข','.',' ','ตัวอย่าง'],z={pre,tokens:['ก.ข.',' ','ตัวอย่าง'],chosen:[{i:0,j:4,start:0,end:4}],proposals:[{i:0,j:4,start:0,end:4},{i:0,j:2,start:0,end:2},{i:2,j:4,start:2,end:4}]};
const u=units(text,0,4,pre),alt='ต.ถ. ตัวอย่าง',up=units(alt,0,4,['ต','.','ถ','.',' ','ตัวอย่าง']);
if(JSON.stringify(u.map(x=>[...x]))!==JSON.stringify(up.map(x=>[...x])))throw Error('identity');
const pos=route(text,z,heads),negative=route(text,z,[heads[0],heads[1],{...heads[2],bias:-3.25}]);
if(JSON.stringify(pos)!==JSON.stringify(['ก.','ข.',' ','ตัวอย่าง'])||JSON.stringify(negative)!==JSON.stringify(pre))throw Error('synthetic marker route smoke');
const samples=JSON.parse(fs.readFileSync('timing-raw-private.json')),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function spans(t){let a=0;return t.map(x=>{let b=a+x.length,p=[a,b];a=b;return p})}
function outside(t,a){return spans(t).filter(([i,j])=>!a.some(([u,v])=>i>=u&&j<=v)).map(r=>r.join(':'))}
const results={};
for(const [name,seq]of Object.entries(samples)){
 const stats={eligibleFull:0,repaired:0},times=[[],[]];let checks=0,noShape=0,shapeMatches=0;
 for(const t of seq){const shapes=initialSpans(t),z=trace(m,t),base=B.tokenize(t),p=P.tokenize(t),q=Q.tokenize(t),expected=shapes.length?route(t,z,heads,stats):base;
  if(JSON.stringify(base)!==JSON.stringify(z.tokens)||JSON.stringify(p)!==JSON.stringify(q)||JSON.stringify(p)!==JSON.stringify(expected)||p.join('')!==t||JSON.stringify(outside(p,shapes))!==JSON.stringify(outside(base,shapes)))throw Error('parity/outside');
  if(!shapes.length){noShape++;if(JSON.stringify(p)!==JSON.stringify(base))throw Error('no shape regression')}shapeMatches+=shapes.length;
  const legal=new Set([...seg.segment(t)].map(x=>x.index)),pre=new Set([0,...spans(z.pre).map(x=>x[1])]);let at=0;for(const x of p){if(at&&(!legal.has(at)||!pre.has(at))||/\s/u.test(x)&&!/^\s+$/u.test(x))throw Error('pretoken/EGC/whitespace');at+=x.length}
  checks++;
 }
 let sink=0;
 for(let i=-4;i<15;i++)for(const arm of i%2===0?[0,1]:[1,0]){
  const mod=arm?P:B,t=performance.now();for(const x of seq){const z=mod.tokenize(x);if(z.join('')!==x)throw Error('roundtrip');sink+=z.length}
  if(i>=0)times[arm].push(performance.now()-t)
 }
 if(!sink)throw Error('timing sink');const med=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)],ratio=med(times[1].map((x,i)=>x/times[0][i]));
 results[name]={rows:seq.length,chars:seq.reduce((s,t)=>s+t.length,0),checks,noShape,shapeMatches,...stats,baseMedianMS:med(times[0]),syntheticMedianMS:med(times[1]),pairedMedianRatio:ratio,medianRatio:med(times[1])/med(times[0]),times};
}
const pk=JSON.parse(fs.readFileSync('package-aggregate.json')),pass=pk.newBytes<=100000&&pk.delta<=5000&&results.ordinary.pairedMedianRatio<=1.15;
const out={scope:'Actual packed nonzero SYNTHETIC heads only, original train raw and predefined invented target stress, no gold or prediction scoring',affinity:fs.readFileSync('/proc/self/status','utf8').match(/Cpus_allowed_list:\s*(.*)/)[1],warmups:4,rounds:15,identityInvariant:true,A0A1FixtureParity:true,checks:results.ordinary.checks+results.stress.checks,results,package:pk,gate:pass};
fs.writeFileSync('feasibility-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{...v,times:undefined}]))},null,2))
