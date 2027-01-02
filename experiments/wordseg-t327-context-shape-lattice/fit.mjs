import fs from 'node:fs';import{createModel}from'./runtime-adapter.mjs';import{build,addContext,CONTEXT_DIM}from'./lattice.mjs';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>{const f='../T324-neural32-routing/sparse-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;if(cfg.bits!==18)throw Error('width');return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))}));
const logits=seeds.map(s=>[0,1,2].map(k=>{let b=fs.readFileSync('../T324-neural32-routing/fit'+k+'-s'+s+'-oof-logits-private.f32');if(b.length!==F.length*4)throw Error('width');return new Float32Array(b.buffer,b.byteOffset,b.length/4)}));
const D=CONTEXT_DIM,stats=seeds.map(s=>[0,1,2].map(k=>({fd:fs.openSync('fit-'+s+'-outer'+k+'-private.f32','w'),buf:new Float32Array(4096*(D+1)),u:0,rows:0,arcs:0,positive:0,base:0,byScoredFold:[0,0,0],byFitFold:[0,0,0]})));
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push(at+':'+(at+t.length));at+=t.length}return new Set(a)}
let used=0,idx=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(r.partition!=='train')throw Error('nontrain');
 if(/[.ฯ]/u.test(r.text)||[...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){idx+=RN[i];continue;}
 used++;for(const ss of stats)for(let fit=0;fit<3;fit++)if(fit!==k)ss[3-fit-k].rows++;
 const g=spans(r.tokens);const rr=runs(r.text).filter(x=>x.thai);let before=idx;
 for(const run of rr){
  const gaps=[];for(const {t}of features(run.text)){if(F[idx]!==k)throw Error('fold');gaps.push([t,idx++]);}
  for(let si=0;si<seeds.length;si++)for(let fit=0;fit<3;fit++){
   if(fit===k)continue;const outer=3-fit-k;if(outer===fit||outer===k)throw Error('outer leakage');
   const model=models[si][fit],q=stats[si][outer],z=model.boundary(run.text),a=build(z,run.text),ctx=new Float32Array(run.text.length).fill(NaN);
   for(const [t,id] of gaps)ctx[t]=logits[si][fit][id];
   for(const edges of a.edges)for(const e of edges){const x=addContext(e,z,ctx);
    if(x.length!==D||!x.every(Number.isFinite))throw Error('shape');
    const y=+g.has((e.a+run.start)+':'+(e.b+run.start));q.arcs++;q.positive+=y;q.base+=e.base;q.byScoredFold[k]++;q.byFitFold[fit]++;
    q.buf[q.u++]=y;for(const v of x)q.buf[q.u++]=v;
    if(q.u===q.buf.length){fs.writeSync(q.fd,Buffer.from(q.buf.buffer));q.u=0}
   }
  }
 }
 if(idx-before!==RN[i])throw Error('coverage');
}
if(idx!==F.length)throw Error('coverage');for(let si=0;si<seeds.length;si++)for(let k=0;k<3;k++){const q=stats[si][k];if(q.u)fs.writeSync(q.fd,Buffer.from(q.buf.buffer,0,q.u*4));fs.closeSync(q.fd);if(q.byScoredFold[k]!==0||q.byFitFold[k]!==0||!q.arcs)throw Error('nested leakage');delete q.fd;delete q.buf;delete q.u;}
fs.writeFileSync('fit-data-aggregate.json',JSON.stringify({usedRows:used,seeds,dimension:D,pureDimension:30,stats},null,2)+'\n');console.log('nested rows',used,'arcs',stats.map(a=>a.map(q=>q.arcs)));
