import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json','utf8')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json','utf8'));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
const seeds=[6101,7103],widths=['base','repeat','new','T341new'],models=[];
for(let si=0;si<seeds.length;si++){
 const s=seeds[si],A=[];
 for(const arm of widths){
  const w=20,{createModel}=await import('../T274-width-oof/runtime-20/runtime.mjs'),B=[];
  for(let k=0;k<3;k++){
   const tag=arm+'-f'+k+'-s'+s+'-ep4',f=arm==='base'?'../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4':arm==='T341new'?'../T341-combined-natural-nested/new-f'+k+'-s'+s+'-ep4':tag,raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));if(cfg.bits!==w)throw Error('width');cfg.threshold=-.3;const weight=Int8Array.from(raw.subarray(8),i=>lev[i]);if(weight.length!==(1<<w))throw Error('shape');
   const model=createModel(cfg,weight);let packed=null,plain=null;
   if(arm==='new'||arm==='repeat'){const dir='./packages/'+tag,wd=unpackWeights(fs.readFileSync(dir+'/weights.rans'));if(wd.length!==weight.length||!wd.every((q,i)=>q===weight[i]))throw Error('packed weight parity');packed=await import(dir+'/runtime.mjs');plain=await import('./plain/'+tag+'/runtime.mjs');}
   B.push({model,packed,plain,cfg,weight,scoreChecks:0,tokenChecks:0})
  }
  A.push(B)
 }
 models.push(A)
}
const groups={},foldTotals=seeds.map(()=>widths.map(()=>[0,1,2].map(()=>Array(5).fill(0))));let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],strict=![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length;
 let q,g,long;if(strict){n++;g=spans(r.tokens);long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t));q=groups[roots[i]]??=seeds.map(()=>widths.map(()=>Array(5).fill(0)));}
 const featuresByRun=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let si=0;si<seeds.length;si++)for(let wi=0;wi<widths.length;wi++){
  const m=models[si][wi][k],w=20,p=m.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');
  if(wi===1||wi===2){if(JSON.stringify(p)!==JSON.stringify(m.packed.tokenize(r.text))||JSON.stringify(p)!==JSON.stringify(m.plain.tokenize(r.text)))throw Error('packed token parity');m.tokenChecks++;
   for(const run of featuresByRun){const z=m.model.boundary(run.text);for(const {t,f} of run.features){let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]&((1<<w)-1)];const want=Math.fround(sum*m.cfg.scale+m.cfg.bias);if(z[t]!==want)throw Error('direct score parity');m.scoreChecks++;}}
  }
  if(!strict)continue;const ps=new Set(spans(p).map(x=>x[0]));let c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length];for(let j=0;j<5;j++){q[si][wi][j]+=c[j];foldTotals[si][wi][k][j]+=c[j]}
 }
}
const parity=models.map((S,si)=>S.map((W,wi)=>W.map((M,k)=>({seed:seeds[si],width:widths[wi],fold:k,scoreChecks:M.scoreChecks,tokenChecks:M.tokenChecks}))));
fs.writeFileSync('parity-aggregate.json',JSON.stringify({rows:rows.length,foldTotals,parity},null,2)+'\n');
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));console.log('strict rows',n,'clusters',Object.keys(groups).length);
