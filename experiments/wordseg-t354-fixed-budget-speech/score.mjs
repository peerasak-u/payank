import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel} from '../T274-width-oof/runtime-20/runtime.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const B='../T341-combined-natural-nested/',S='../T342-seed-soup/';
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
const modes=['6101','7103','rounded'],arms=['natural','replace'],models=[],level=[-127,-80,-48,-24,0,16,32,64];
for(const mode of modes){
 const A=[];
 for(const arm of arms){
  const F=[];
  for(let k=0;k<3;k++){
   const soup=mode==='rounded',replace=arm==='replace',tag=soup?'rounded-'+(replace?'replace':'new')+'-f'+k:(replace?'replace':'new')+'-f'+k+'-s'+mode+'-ep4',dir=(replace?'./':soup?S:B);
   let raw,cfg,w;
   if(soup){
    raw=fs.readFileSync(dir+tag+'-weights-private.bin');cfg=JSON.parse(fs.readFileSync(dir+tag+'-config.json'));
    w=new Int8Array(raw.buffer,raw.byteOffset,raw.length);
    if(replace){const a=models[0][1][k],b=models[1][1][k];if(cfg.bias!==(a.cfg.bias+b.cfg.bias)/2||cfg.scale!==a.cfg.scale)throw Error('soup config');
    for(let i=0;i<w.length;i++){const sum=a.w[i]+b.w[i],want=level.slice().sort((x,y)=>Math.abs(sum-2*x)-Math.abs(sum-2*y)||Math.abs(x)-Math.abs(y)||x-y)[0];if(w[i]!==want)throw Error('soup rounding')}}
   }else{
    raw=fs.readFileSync(dir+tag+'.bin');cfg=JSON.parse(fs.readFileSync(dir+tag+'.json'));if(cfg.bits!==20)throw Error('bits');cfg.threshold=-.3;
    const lev=new Int8Array(raw.buffer,raw.byteOffset,8);if(!level.every((v,i)=>v===lev[i]))throw Error('codebook');w=Int8Array.from(raw.subarray(8),i=>lev[i]);
    if(replace){const target=B+'new-f'+k+'-s'+mode+'-ep0';for(const ext of ['.bin','.json']){const actual=fs.readFileSync(dir+tag.replace('ep4','ep0')+ext),expect=fs.readFileSync(target+ext);if(!actual.equals(expect))throw Error('initial state parity')}}
   }
   if(w.length!==1<<20||cfg.threshold!==-.3)throw Error('shape');
   let packed=null,plain=null;
   if(replace){const d='./packages/'+tag,wd=unpackWeights(fs.readFileSync(d+'/weights.rans'));if(!wd.every((x,i)=>x===w[i])||wd.length!==w.length)throw Error('packed weight');packed=await import(d+'/runtime.mjs');plain=await import('./plain/'+tag+'/runtime.mjs')}
   F.push({cfg,w,model:createModel(cfg,w),packed,plain,scoreChecks:0,tokenChecks:0});
  }
  A.push(F);
 }
 models.push(A);
}
const groups={},foldTotals=modes.map(()=>arms.map(()=>[0,1,2].map(()=>Array(5).fill(0))));let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;
 let q,g,long;if(strict){n++;g=spans(r.tokens);long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t));q=groups[roots[i]]??=modes.map(()=>arms.map(()=>Array(5).fill(0)));}
 const featuresByRun=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let mi=0;mi<modes.length;mi++)for(let ai=0;ai<arms.length;ai++){
  const m=models[mi][ai][k],p=m.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');
  if(ai===1){if(JSON.stringify(p)!==JSON.stringify(m.packed.tokenize(r.text))||JSON.stringify(p)!==JSON.stringify(m.plain.tokenize(r.text)))throw Error('packed token parity');m.tokenChecks++;
   for(const run of featuresByRun){const z=m.model.boundary(run.text);if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal parity');for(const {t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=m.w[f[j]];const want=Math.fround(sum*m.cfg.scale+m.cfg.bias);if(z[t]!==want)throw Error('direct score parity');m.scoreChecks++;}}
  }
  if(!strict)continue;const ps=new Set(spans(p).map(x=>x[0]));let c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length];for(let j=0;j<5;j++){q[mi][ai][j]+=c[j];foldTotals[mi][ai][k][j]+=c[j]}
 }
}
const parity=models.map((S,mi)=>S.map((A,ai)=>A.map((M,k)=>({mode:modes[mi],arm:arms[ai],fold:k,scoreChecks:M.scoreChecks,tokenChecks:M.tokenChecks}))));
fs.writeFileSync('parity-aggregate.json',JSON.stringify({rows:rows.length,foldTotals,parity,allReplacementDenseArraysVerified:true,allInitialStateParity:true},null,2)+'\n');
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));console.log('strict rows',n,'clusters',Object.keys(groups).length);
