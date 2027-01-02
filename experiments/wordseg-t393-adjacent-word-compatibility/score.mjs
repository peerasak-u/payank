import fs from'node:fs';import{performance}from'node:perf_hooks';import{pathToFileURL}from'node:url';import{unpackWeights}from'./unpack8.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import crypto from'node:crypto';
if(!JSON.parse(fs.readFileSync('oracle-aggregate.json')).allGatesPass||!fs.existsSync('fit-aggregate.json'))throw Error('gate');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const policies=['6101','7103','rounded'],arms=['base','pair','arc'],thai=/^[ก-ฮะ-ฺเ-๎]+$/u,comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const packages=JSON.parse(fs.readFileSync('package-aggregate.json')).packages,models=[];
for(const policy of policies){let folds=[];for(let k=0;k<3;k++){
 let w,cfg;if(policy==='rounded'){let f='../T342-seed-soup/rounded-new-f'+k,raw=fs.readFileSync(f+'-weights-private.bin');w=new Int8Array(raw.buffer,raw.byteOffset,raw.length);cfg=JSON.parse(fs.readFileSync(f+'-config.json'))}
 else{let f='../T341-combined-natural-nested/new-f'+k+'-s'+policy+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8);w=Int8Array.from(raw.subarray(8),i=>lev[i]);cfg=JSON.parse(fs.readFileSync(f+'.json'));delete cfg.bits;cfg.threshold=-.3}
 let a=[];for(const arm of arms){
  const tag=policy+'-f'+k+'-'+arm,d='packages/'+tag,q='plain/'+tag;
  for(const[n,h]of Object.entries(packages[tag].manifest))if(crypto.createHash('sha256').update(fs.readFileSync(d+'/'+n)).digest('hex')!==h)throw Error('frozen manifest');
  const c=JSON.parse(fs.readFileSync(d+'/result.json')),wd=unpackWeights(fs.readFileSync(d+'/weights.rans'));if(wd.length!==w.length||!wd.every((v,j)=>v===w[j])||c.scale!==cfg.scale||c.bias!==cfg.bias||c.threshold!==cfg.threshold)throw Error('dense config parity');
  const packed=await import(pathToFileURL(process.cwd()+'/'+d+'/runtime.mjs')),plain=await import(pathToFileURL(process.cwd()+'/'+q+'/runtime.mjs'));
  const m=plain.createModel(c,w),zero=arm==='base'?null:plain.createModel({...c,head:{...c.head,weights:Array(64).fill(0)}},w);
  a.push({c,w,m,zero,packed,plain,tokens:0,scores:0,zeros:0,dot:0});
 }folds.push(a);
}models.push(folds)}
const groups={},foldTotals=policies.map(()=>arms.map(()=>[0,1,2].map(()=>Array(9).fill(0))));
let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;
 let q,g,long,short,gc;if(strict){n++;g=spans(r.tokens);long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t));short=g.filter(([_,t])=>t.length<=3);gc=cuts(r.tokens);q=groups[roots[i]]??=policies.map(()=>arms.map(()=>Array(9).fill(0)))}
 const fby=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let pi=0;pi<policies.length;pi++){
  let base;
  for(let ai=0;ai<arms.length;ai++){
   const m=models[pi][k][ai],p=m.m.tokenize(r.text),s=JSON.stringify(p);if(p.join('')!==r.text||s!==JSON.stringify(m.packed.tokenize(r.text))||s!==JSON.stringify(m.plain.tokenize(r.text)))throw Error('package token parity');m.tokens++;
   if(ai===0)base=s;else{if(JSON.stringify(m.zero.tokenize(r.text))!==base)throw Error('zero exact parity');m.zeros++;if(/[.ฯ]/u.test(r.text)){if(s!==base)throw Error('dot parity');m.dot++}}
   if(ai===0){for(const run of fby){const z=m.m.boundary(run.text);if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal parity');for(const{t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=m.w[f[j]];if(z[t]!==Math.fround(sum*m.c.scale+m.c.bias))throw Error('native score parity');m.scores++}}}
   if(!strict)continue;
   const ps=new Set(spans(p).map(v=>v[0])),pc=cuts(p),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length,short.filter(([x])=>ps.has(x)).length,short.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];for(let j=0;j<c.length;j++){q[pi][ai][j]+=c[j];foldTotals[pi][ai][k][j]+=c[j]}
  }
 }
}
if(n!==8445||Object.keys(groups).length!==7513)throw Error('strict source grouped counts');
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));
const parity=models.map((p,pi)=>p.map((f,k)=>f.map((m,ai)=>({policy:policies[pi],fold:k,arm:arms[ai],tokens:m.tokens,scores:m.scores,zeros:m.zeros,dot:m.dot}))));
fs.writeFileSync('score-aggregate.json',JSON.stringify({scope:'Fixed original train-source outer grouped diagnostic only, 8445 strict rows, no independent/official/retired. Exact packed/plain/dense and zero-head/native-score parity.',rows:n,clusters:Object.keys(groups).length,foldTotals,parity},null,2)+'\n');
console.log('score parity',n,Object.keys(groups).length);
const sample=Array.from({length:100},(_,i)=>(i*97+37)%rows.length),speed=[];const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
for(let pi=0;pi<policies.length;pi++){
 const time=a=>{let t=performance.now();for(const i of sample)models[pi][fold[i]][a].packed.tokenize(rows[i].text);return performance.now()-t};
 for(let a=1;a<3;a++){for(let j=0;j<4;j++)for(const x of [0,a])time(x);const pairs=[];for(let j=0;j<15;j++){let t=[];for(const x of j%2?[a,0]:[0,a])t[x===0?0:1]=time(x);pairs.push(t)}
 speed.push({policy:policies[pi],arm:arms[a],pairs:15,baselineMs:med(pairs.map(v=>v[0])),candidateMs:med(pairs.map(v=>v[1])),pairedMedianRatio:med(pairs.map(v=>v[1]/v[0]))})}
}
fs.writeFileSync('speed-aggregate.json',JSON.stringify({scope:'Actual compact package warm serial CPU 100 deterministic original train-source rows, 15 interleaved pairs per arm and policy, no production hardware claim.',speed},null,2)+'\n');console.log(speed);
