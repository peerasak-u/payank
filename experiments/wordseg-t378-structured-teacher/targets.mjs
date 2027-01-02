import fs from 'node:fs';import{createModel}from'../T274-width-oof/runtime-20/runtime.mjs';import{marginals}from'./posterior.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),F=fs.readFileSync(P+'folds-private.u8'),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json'));
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(fit=>{const file='../T308-selective-routing/sparse-f'+fit+'-s'+s+'-ep4',r=fs.readFileSync(file+'.bin'),lev=new Int8Array(r.buffer,r.byteOffset,8),cfg=JSON.parse(fs.readFileSync(file+'.json'));cfg.threshold=-.3;if(cfg.bits!==20)throw Error('bits');const w=Int8Array.from(r.subarray(8),i=>lev[i]),theta=JSON.parse(fs.readFileSync('theta-f'+fit+'-s'+s+'.json'));if(theta.length!==24)throw Error('theta');return{cfg,w,m:createModel(cfg,w),theta}}));
const local=[0,1,2].map(k=>{let n=0;const a=new Int32Array(F.length).fill(-1);for(let i=0;i<F.length;i++)if(F[i]!==k)a[i]=n++;return a;});
const old=[0,1,2].map(k=>{const b=fs.readFileSync('../T278-nested-distill-oof/outer'+k+'-soft-private.f32');return new Float32Array(b.buffer,b.byteOffset,b.length/4);});
const outputs=seeds.map(s=>[0,1,2].map(k=>({plain:new Float32Array(old[k].length).fill(NaN),structured:new Float32Array(old[k].length).fill(NaN),count:0,byFit:[0,0,0],byScore:[0,0,0],sumDiff:0,maxDiff:0,changedSign:0,changedTarget:0})));
let ix=0;
function sigmoid(x){return 1/(1+Math.exp(-x))}
for(let j=0;j<rows.length;j++){
 const r=rows[j],score=fold[j],start=ix;if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('source');
 let at=0;const S=new Set(r.tokens.map(x=>at+=x.length));at=0;const L=new Set(r.longTokens.map(x=>at+=x.length)),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),rr=[];
 for(const run of runs(r.text)){if(!run.thai)continue;const ff=[];for(const{t,f}of features(run.text)){const pos=run.start+t;const y=+S.has(pos);let gi=-1;if(!mask.has(pos)){if(F[ix]!==score||M[43*ix]!==y||M[43*ix+1]!==+L.has(pos))throw Error('label');for(let k=0;k<41;k++)if(M[43*ix+2+k]!==f[k])throw Error('feature');gi=ix++;}ff.push({t,f,y,gi})}if(ff.length)rr.push({run,ff})}
 if(ix-start!==RN[j])throw Error('count');
 for(let si=0;si<2;si++)for(let fit=0;fit<3;fit++){if(fit===score)continue;const outer=3-fit-score;if(outer===fit||outer===score)throw Error('leak');const m=models[si][fit],q=outputs[si][outer];
  for(const{run,ff}of rr){const rawZ=m.m.boundary(run.text);if(rawZ.filter(Number.isFinite).length!==ff.length)throw Error('legal');
   const z=ff.map(({t,f})=>{let s=0;for(let k=0;k<31;k++)s+=m.w[f[k]];if(rawZ[t]!==Math.fround(s*m.cfg.scale+m.cfg.bias))throw Error('native unary parity');return rawZ[t]+.3}),p=marginals(z,ff.map(x=>x.t),run.text.length,m.theta);
   for(let k=0;k<ff.length;k++){const{gi,y}=ff[k];if(gi<0)continue;const i=local[outer][gi];if(i<0||Number.isFinite(q.plain[i]))throw Error('positions/duplicate');const u=sigmoid(z[k]/2),v=p[k];if(v< -1e-7||v>1+1e-7)throw Error('probability');
    q.plain[i]=.25*old[outer][i]+.6*y+.15*u;q.structured[i]=.25*old[outer][i]+.6*y+.15*v;
    if(q.plain[i]<0||q.plain[i]>1||q.structured[i]<0||q.structured[i]>1)throw Error('target');
    const diff=Math.abs(v-u);q.sumDiff+=diff;q.maxDiff=Math.max(q.maxDiff,diff);q.changedSign+=(u>.5)!==(v>.5);q.changedTarget+=q.plain[i]!==q.structured[i];q.count++;q.byFit[fit]++;q.byScore[score]++;
   }
  }
 }
}
if(ix!==F.length)throw Error('coverage');
for(let si=0;si<2;si++)for(let k=0;k<3;k++){const q=outputs[si][k];if(q.count!==old[k].length||q.byFit[k]||q.byScore[k]||!q.plain.every(Number.isFinite)||!q.structured.every(Number.isFinite))throw Error('leak/coverage');for(const a of ['plain','structured']){fs.writeFileSync(a+'-f'+k+'-s'+seeds[si]+'-private.f32',Buffer.from(q[a].buffer));delete q[a]}q.meanAbsPosteriorDifference=q.sumDiff/q.count;}
fs.writeFileSync('target-aggregate.json',JSON.stringify({rows:rows.length,positions:ix,allLegalPosterior:true,maskedLatent:true,trueOuterExclusion:true,seeds,outputs},null,2)+'\n');console.log(outputs);
