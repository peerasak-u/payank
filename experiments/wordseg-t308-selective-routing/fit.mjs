import fs from 'node:fs';import {createModel} from './runtime-adapter.mjs';import {candidates,utility,N} from './router-core.mjs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const seeds=[6101,7103],mods=seeds.map(s=>[0,1,2].map(k=>{const f='sparse-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))}));
const logits=seeds.map(s=>[0,1,2].map(k=>{const b=fs.readFileSync('fit'+k+'-s'+s+'-oof-logits-private.f32');if(b.length!==F.length*4)throw Error('length');return new Float32Array(b.buffer,b.byteOffset,b.length/4)}));
const A=seeds.map(()=>[0,1,2].map(()=>({xx:Array.from({length:N},()=>Array(N).fill(0)),xy:Array(N).fill(0),n:0,sum:0,positive:0,negative:0,geometries:[0,0,0],scoredFoldCounts:[0,0,0]})));
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push(at+':'+(at+t.length));at+=t.length}return new Set(a)}
let idx=0,calibrationRows=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(/[.ฯ]/u.test(r.text)||[...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){idx+=RN[i];continue;}
 calibrationRows++;const g=spans(r.tokens);let base=idx;
 for(const run of runs(r.text)){
  if(!run.thai)continue;
  const gaps=[];for(const {t} of features(run.text)){if(F[idx]!==k)throw Error('fold');gaps.push([t,idx++]);}
  for(let j=0;j<seeds.length;j++)for(let fit=0;fit<3;fit++){
   if(fit===k)continue;const outer=3-fit-k;if(outer===fit||outer===k)throw Error('leakage');
   const ctx=new Float32Array(run.text.length).fill(NaN);for(const [t,id]of gaps)ctx[t]=logits[j][fit][id];
   const z=mods[j][fit].boundary(run.text),stats=A[j][outer];
   for(const cand of candidates(z,ctx,run.text)){
    const x=cand.x,y=utility(cand,g,run.start);stats.n++;stats.sum+=y;stats.positive+=y>0;stats.negative+=y<0;stats.scoredFoldCounts[k]++;
    for(let a=0;a<N;a++){stats.xy[a]+=x[a]*y;for(let b=0;b<N;b++)stats.xx[a][b]+=x[a]*x[b]}
   }
  }
 }
 if(idx-base!==RN[i])throw Error('coverage');
}
if(idx!==F.length)throw Error('coverage');for(let j=0;j<seeds.length;j++)for(let k=0;k<3;k++)if(A[j][k].scoredFoldCounts[k]!==0||!A[j][k].n)throw Error('nested leakage');
fs.writeFileSync('ridge-sufficient-statistics.json',JSON.stringify({calibrationRows,seeds,stats:A},null,2)+'\n');console.log('nested strict rows',calibrationRows,'counts',A.map(a=>a.map(x=>x.n)));
