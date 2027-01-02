import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel as zeroCreate} from './runtime/runtime.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json','utf8')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json','utf8'));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
const seeds=[6101,7103],arms=['base','joint'],slots={base:[...Array(31).keys()],add:[...Array(31).keys(),...Array.from({length:20},(_,i)=>i+41)],replace:[...Array(21).keys(),...Array.from({length:10},(_,i)=>i+41)]},models=[];
for(let si=0;si<seeds.length;si++){
 const s=seeds[si],A=[];
 for(const arm of arms){
  const {createModel}=await import(arm==='base'?'../T274-width-oof/runtime-20/runtime.mjs':'./runtime/runtime.mjs'),B=[];
  for(let k=0;k<3;k++){
   const tag=(arm==='base'?'new':arm)+'-f'+k+'-s'+s+'-ep4',f=arm==='base'?'../T341-combined-natural-nested/'+tag:tag,raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));if(cfg.bits!==20)throw Error('width');cfg.threshold=-.3;if(arm==='joint'){cfg.head=JSON.parse(fs.readFileSync(f+'-head.json')).map(Math.fround);if(cfg.head.length!==73)throw Error('head');}const weight=Int8Array.from(raw.subarray(8),i=>lev[i]);if(weight.length!==(1<<20))throw Error('shape');
   const model=createModel(cfg,weight);let packed=null,plain=null,zero=null;
   if(arm==='base')zero=zeroCreate(cfg,weight);
   else{const dir='./packages/'+tag,wd=unpackWeights(fs.readFileSync(dir+'/weights.rans'));if(wd.length!==weight.length||!wd.every((q,i)=>q===weight[i]))throw Error('packed weight parity');packed=await import(dir+'/runtime.mjs');plain=await import('./plain/'+tag+'/runtime.mjs');}
   B.push({model,packed,plain,zero,cfg,weight,scoreChecks:0,tokenChecks:0});
  }
  A.push(B);
 }
 models.push(A);
}
const groups={},foldTotals=seeds.map(()=>arms.map(()=>[0,1,2].map(()=>Array(5).fill(0))));let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;
 let q,g,long;if(strict){n++;g=spans(r.tokens);long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t));q=groups[roots[i]]??=seeds.map(()=>arms.map(()=>Array(5).fill(0)));}
 const featuresByRun=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let si=0;si<seeds.length;si++)for(let ai=0;ai<arms.length;ai++){
  const m=models[si][ai][k],arm=arms[ai],p=m.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');
  if(arm==='base'){if(JSON.stringify(p)!==JSON.stringify(m.zero.tokenize(r.text)))throw Error('zero-shape token parity');}
  else if(JSON.stringify(p)!==JSON.stringify(m.packed.tokenize(r.text))||JSON.stringify(p)!==JSON.stringify(m.plain.tokenize(r.text)))throw Error('packed token parity');m.tokenChecks++;
  for(const run of featuresByRun){
   const z=m.model.boundary(run.text),zeroZ=arm==='base'?m.zero.boundary(run.text):null;if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal-gap parity');
   for(const {t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]];let score=sum*m.cfg.scale+m.cfg.bias;if(arm==='joint'){const gate=Math.max(0,1-Math.abs(score+.3)/2);if(gate>0){const gs=[[0,1],[2,3,4,5],[6,7,8,9],[10,11,12,13],[14,15,16,17,18,19,20],[21,23,25,27,29],[22,24,26,28,30]],x=gs.map(g=>g.reduce((n,j)=>n+m.weight[f[j]],0)*m.cfg.scale*(1/Math.sqrt(g.length))),h=m.cfg.head;let u=h[72];for(let j=0;j<8;j++){let a=h[56+j];for(let k=0;k<7;k++)a+=h[7*j+k]*x[k];u+=h[64+j]*Math.max(0,a)}score+=.75*gate*Math.tanh(u);}}const want=Math.fround(score);if(z[t]!==want)throw Error('direct score parity '+arm+' seed '+seeds[si]+' row '+i+' gap '+t+' expected '+want+' got '+z[t]);if(arm==='base'&&zeroZ[t]!==z[t])throw Error('zero score parity');m.scoreChecks++;}
  }
  if(!strict)continue;const ps=new Set(spans(p).map(x=>x[0]));let c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length];for(let j=0;j<5;j++){q[si][ai][j]+=c[j];foldTotals[si][ai][k][j]+=c[j]}
 }
}
const parity=models.map((S,si)=>S.map((A,ai)=>A.map((M,k)=>({seed:seeds[si],arm:arms[ai],fold:k,scoreChecks:M.scoreChecks,tokenChecks:M.tokenChecks}))));
fs.writeFileSync('parity-aggregate.json',JSON.stringify({rows:rows.length,foldTotals,parity},null,2)+'\n');
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));console.log('strict rows',n,'clusters',Object.keys(groups).length);
