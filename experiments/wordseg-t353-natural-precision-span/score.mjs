import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const d341='../T346-word-span-probability/';
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
const arms=['natural','oldcombo','paired','combined'],modes=['rounded'],models=[],original=[],level=[-127,-80,-48,-24,0,16,32,64];
for(const arm of arms){
 const byFold=[];
 for(let k=0;k<3;k++){
  const old=[6101,7103].map(seed=>{
   const f=({'base':'../T278-nested-distill-oof/weighted','natural':'../T341-combined-natural-nested/new','oldcombo':'../T349-natural-span-combine/combined','paired':'../T351-precision-span-pairs/paired','combined':'combined'}[arm])+'-f'+k+'-s'+seed+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));if(cfg.bits!==20||!level.every((v,j)=>v===lev[j]))throw Error('config/codebook');
   return {cfg,w:Int8Array.from(raw.subarray(8),i=>lev[i])};
  });
  if(old[0].cfg.scale!==old[1].cfg.scale)throw Error('scale mismatch');
  byFold.push(old);
 }
 original.push(byFold);
}
for(const mode of modes){
 const {createModel}=await import('./runtime-'+mode+'/runtime.mjs'),A=[];
 for(let ai=0;ai<arms.length;ai++){
  const arm=arms[ai],B=[];
  for(let k=0;k<3;k++){
   const tag=mode+'-'+arm+'-f'+k,raw=fs.readFileSync(tag+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(tag+'-config.json'));
   const w=mode==='exact'?new Int16Array(raw.buffer,raw.byteOffset,raw.length/2):new Int8Array(raw.buffer,raw.byteOffset,raw.length);
   if(w.length!==(1<<20))throw Error('weight count');const [a,b]=original[ai][k];
   if(cfg.threshold!==-.3||cfg.bias!==(a.cfg.bias+b.cfg.bias)/2||cfg.scale!==a.cfg.scale/(mode==='exact'?2:1))throw Error('soup config');
   // All entries verified against original seed parameters and fixed quantization.
   for(let i=0;i<w.length;i++){
    const sum=a.w[i]+b.w[i];let want=sum;
    if(mode==='rounded'){want=level.slice().sort((x,y)=>Math.abs(sum-2*x)-Math.abs(sum-2*y)||Math.abs(x)-Math.abs(y)||x-y)[0];}
    if(w[i]!==want)throw Error('weight soup parity');
   }
   if(arm!=='combined'){const [priorDir,priorName]={'natural':['../T342-seed-soup/','new'],'oldcombo':['../T349-natural-span-combine/','combined'],'paired':['../T351-precision-span-pairs/','paired']}[arm],priorTag=tag.replace(arm,priorName);const prior=fs.readFileSync(priorDir+priorTag+'-weights-private.bin');if(!raw.equals(prior)||!fs.readFileSync(tag+'-config.json').equals(fs.readFileSync(priorDir+priorTag+'-config.json')))throw Error('prior parity '+arm);}
   const dir='./packages/'+tag,packedBytes=fs.readFileSync(dir+'/weights.rans'),wd=mode==='exact'?unpackExact(packedBytes):unpackWeights(packedBytes);
   if(wd.length!==w.length||!wd.every((v,j)=>v===w[j]))throw Error('packed array parity');
   B.push({cfg,w,model:createModel(cfg,w),packed:await import(dir+'/runtime.mjs'),plain:await import('./plain/'+tag+'/runtime.mjs'),scoreChecks:0,tokenChecks:0});
  }
  A.push(B);
 }
 models.push(A);
}
const groups={},foldTotals=modes.map(()=>arms.map(()=>[0,1,2].map(()=>Array(5).fill(0))));let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;
 let q,g,long;if(strict){n++;g=spans(r.tokens);long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t));q=groups[roots[i]]??=modes.map(()=>arms.map(()=>Array(5).fill(0)));}
 const featuresByRun=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let mi=0;mi<modes.length;mi++)for(let ai=0;ai<arms.length;ai++){
  const m=models[mi][ai][k],mode=modes[mi],p=m.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');
  if(JSON.stringify(p)!==JSON.stringify(m.packed.tokenize(r.text))||JSON.stringify(p)!==JSON.stringify(m.plain.tokenize(r.text)))throw Error('packed token parity');m.tokenChecks++;
  for(const run of featuresByRun){
   const z=m.model.boundary(run.text),[a,b]=original[ai][k];
   if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal-gap parity');
   for(const {t,f}of run.features){
    let sum=0,s1=0,s2=0;for(let j=0;j<31;j++){sum+=m.w[f[j]];s1+=a.w[f[j]];s2+=b.w[f[j]]}
    const raw=sum*m.cfg.scale+m.cfg.bias,want=Math.fround(raw);
    if(mode==='exact'){
     if(sum!==s1+s2)throw Error('integer sum mismatch');const avg=(s1*a.cfg.scale+a.cfg.bias+s2*b.cfg.scale+b.cfg.bias)/2;if(Math.abs(raw-avg)>1e-12)throw Error('mean logit arithmetic mismatch');
    }
    if(z[t]!==want)throw Error('direct score parity '+mode+' row '+i+' gap '+t);m.scoreChecks++;
   }
  }
  if(!strict)continue;const ps=new Set(spans(p).map(x=>x[0]));let c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length];for(let j=0;j<5;j++){q[mi][ai][j]+=c[j];foldTotals[mi][ai][k][j]+=c[j]}
 }
}
const parity=models.map((S,mi)=>S.map((A,ai)=>A.map((M,k)=>({mode:modes[mi],arm:arms[ai],fold:k,scoreChecks:M.scoreChecks,tokenChecks:M.tokenChecks}))));
fs.writeFileSync('parity-aggregate.json',JSON.stringify({rows:rows.length,foldTotals,parity,allDenseArraysVerified:true},null,2)+'\n');
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));console.log('strict rows',n,'clusters',Object.keys(groups).length);
