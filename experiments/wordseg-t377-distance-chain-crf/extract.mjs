import fs from 'node:fs';import{createModel}from'../T274-width-oof/runtime-20/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),F=fs.readFileSync(P+'folds-private.u8'),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json'));
const groupMap=new Map;for(let i=0;i<roots.length;i++){if(groupMap.has(roots[i])&&groupMap.get(roots[i])!==fold[i])throw Error('group leakage');groupMap.set(roots[i],fold[i]);}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>{const file='../T308-selective-routing/sparse-f'+k+'-s'+s+'-ep4',r=fs.readFileSync(file+'.bin'),lev=new Int8Array(r.buffer,r.byteOffset,8),cfg=JSON.parse(fs.readFileSync(file+'.json'));if(cfg.bits!==20)throw Error('bits');cfg.threshold=-.3;const w=Int8Array.from(r.subarray(8),i=>lev[i]);return{cfg,w,m:createModel(cfg,w)}}));
const st=seeds.map(s=>[0,1,2].map(k=>({out:[],nSeq:0,nPos:0,nRows:0,byFit:[0,0,0],byScore:[0,0,0],pair:[0,0,0],start:[0,0,0],end:[0,0,0],positives:0})));
const bucket=n=>n<=2?0:n<=4?1:2;
let ix=0,strictRows=0;
for(let j=0;j<rows.length;j++){
 const r=rows[j],k=fold[j],startIX=ix; if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('source');
 let at=0;const S=new Set(r.tokens.map(x=>at+=x.length));at=0;const L=new Set(r.longTokens.map(x=>at+=x.length)),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),strict=mask.size===0,rr=[];
 for(const run of runs(r.text)){if(!run.thai)continue;let ff=[];for(const{t,f}of features(run.text)){const p=run.start+t;if(mask.has(p))continue;if(F[ix]!==k||M[43*ix]!==+S.has(p)||M[43*ix+1]!==+L.has(p))throw Error('matrix label/order');for(let v=0;v<41;v++)if(M[43*ix+2+v]!==f[v])throw Error('features');ix++;ff.push({t,f,y:+S.has(p)});}if(strict&&ff.length)rr.push({run,ff});}
 if(ix-startIX!==RN[j])throw Error('row length');if(!strict)continue;strictRows++;
 for(let si=0;si<2;si++)for(let fit=0;fit<3;fit++){if(fit===k)continue;const outer=3-fit-k;if(outer===fit||outer===k)throw Error('outer leakage');const q=st[si][outer],m=models[si][fit];q.nRows++;q.byFit[fit]++;q.byScore[k]++;
  for(const{run,ff}of rr){const z=m.m.boundary(run.text);if(z.filter(Number.isFinite).length!==ff.length)throw Error('legal gap mismatch');
   let a=bucket(ff[0].t),b=bucket(run.text.length-ff.at(-1).t);q.out.push(ff.length,a,b);q.nSeq++;q.start[a]++;q.end[b]++;
   for(let i=0;i<ff.length;i++){const{t,f,y}=ff[i];let sum=0;for(let f0=0;f0<31;f0++)sum+=m.w[f[f0]];if(z[t]!==Math.fround(sum*m.cfg.scale+m.cfg.bias))throw Error('unary parity');
    const d=i?bucket(t-ff[i-1].t):0;if(i)q.pair[d]++;q.out.push(z[t]+.3,y,d);q.nPos++;q.positives+=y;}
  }
 }
}
if(ix!==F.length)throw Error('coverage');
for(let si=0;si<2;si++)for(let k=0;k<3;k++){const q=st[si][k];if(q.byFit[k]||q.byScore[k])throw Error('leak');fs.writeFileSync('fit-f'+k+'-s'+seeds[si]+'-private.f32',Buffer.from(Float32Array.from(q.out).buffer));delete q.out}
fs.writeFileSync('prepare-aggregate.json',JSON.stringify({strictRows,fullFeatureReplay:true,groupCount:groupMap.size,outerExcluded:true,seeds,stats:st},null,2)+'\n');console.log(st);
