import fs from 'node:fs';import crypto from 'node:crypto';import{performance}from'node:perf_hooks';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),ids=J('../T446-capacity-ceiling/rows-private.json'),P='../T449-duration-full-fit/';
const W=fs.readFileSync(P+'fit-weight-private.f32'),weights=new Float32Array(W.buffer,W.byteOffset,W.length/4),M=fs.readFileSync(P+'fit-matrix-private.u32'),mat=new Uint32Array(M.buffer,M.byteOffset,M.length/4);
function cuts(ts){const c=new Set;let n=0;for(const t of ts){n+=t.length;c.add(n)}c.delete(n);return c}
function spans(ts){const a=new Set;let n=0;for(const t of ts){if(t.trim())a.add(n+':'+(n+t.length));n+=t.length}return a}
const rows=ids.map(x=>{const r=raw[x.i],mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),c=cuts(r.tokens),gaps=[];for(const run of runs(r.text))if(run.thai)for(const{t,f}of features(run.text)){const k=run.start+t;gaps.push({run:run.text,t,f,offset:k,known:!mask.has(k),y:+c.has(k)})}return{...x,text:r.text,tokens:r.tokens,gaps}});
if(rows.reduce((n,r)=>n+r.gaps.filter(x=>x.known).length,0)!==55243)throw Error('known count');
const control=[21,22,25,26,29],controlB=[23,24,27,28,30],left=[21,23,25,27,29],right=[22,24,26,28,30];
function scoreFeature(w,f,a){let sum=0;for(let j=0;j<(a==='D'?31:21);j++)sum+=w[f[j]];if(a!=='D')for(const g of a==='S'?[left,right]:[control,controlB]){let hi=0,lo=0;for(const j of g){hi=Math.max(hi,w[f[j]]);lo=Math.min(lo,w[f[j]])}sum+=hi+lo}return sum}
const F=(tp,p,g)=>200*tp/(p+g),out={},models=[],pack=J('pack-aggregate.json');
let totalParity=0,totalGaps=0;
for(const name of Object.keys(pack.arms)){const a=name[0],b=fs.readFileSync(name+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J('packages/'+name+'/result.json');
 const d=await import('./runtime-'+a+'/runtime.mjs'),p=await import('./packages/'+name+'/runtime.mjs'),direct=d.createModel(cfg,w),packed=p.createModel(cfg,w);models.push({name,p,ms:[]});
 let tp=0,wp=0,wg=0,extra=0,miss=0,bce=0,totalW=0,index=0,shortGold=0,shortTP=0,parity=0,legal=0;
 for(const r of rows){
  const t=direct.tokenize(r.text),u=p.tokenize(r.text);if(t.join('')!==r.text||JSON.stringify(t)!==JSON.stringify(u))throw Error('token parity');parity++;
  const runscores=new Map;for(const run of runs(r.text))if(run.thai&&!runscores.has(run.text))runscores.set(run.text,[direct.boundary(run.text),packed.boundary(run.text)]);
  for(const g of r.gaps){const [z,v]=runscores.get(g.run),expected=Math.fround(scoreFeature(w,g.f,a)*cfg.scale+cfg.bias);if(z[g.t]!==expected||v[g.t]!==expected)throw Error('native score parity');legal++;if(!g.known)continue;
   if(mat[index*43]!==g.y)throw Error('hard target parity');for(let k=0;k<31;k++)if(mat[index*43+2+k]!==g.f[k])throw Error('feature parity');
   let x=Math.max(-15,Math.min(15,expected));const prob=1/(1+Math.exp(-x));bce+=weights[index]*(-g.y*Math.log(prob)-(1-g.y)*Math.log(1-prob));totalW+=weights[index];index++;
  }
  if(r.strict){const gs=spans(r.tokens),ps=spans(t),gc=cuts(r.tokens),pc=cuts(t);for(const q of gs){tp+=+ps.has(q);const [s,e]=q.split(':').map(Number);if(e-s<=3){shortGold++;shortTP+=+ps.has(q)}}wp+=ps.size;wg+=gs.size;for(const q of pc)extra+=+!gc.has(q);for(const q of gc)miss+=+!pc.has(q)}
 }
 if(index!==55243)throw Error('parity count');totalParity+=parity;totalGaps+=legal;
 out[name]={strictWordF1:F(tp,wp,wg),shortRecall:100*shortTP/shortGold,extra,miss,weightedBCE:bce/totalW,tokenParity:parity,allLegalScoreParity:legal,knownGaps:index,bytes:pack.arms[name].bytes};
}
const sample=[...rows].sort((a,b)=>crypto.createHash('sha256').update('T449-speed:'+a.i).digest('hex').localeCompare(crypto.createHash('sha256').update('T449-speed:'+b.i).digest('hex'))).slice(0,100).map(r=>r.text);
function time(m){let s=performance.now();for(const t of sample)if(m.p.tokenize(t).join('')!==t)throw Error('speed parity');return performance.now()-s}
for(let i=0;i<5;i++)for(const m of models)time(m);
for(let i=0;i<15;i++)for(let j=0;j<models.length;j++){const m=models[(i+j)%models.length];m.ms.push(time(m))}
for(const m of models)out[m.name].medianMs=[...m.ms].sort((a,b)=>a-b)[7];
const gate={};for(const seed of [6101,7103]){const D=out['D-s'+seed+'-ep16'],R=out['R-s'+seed+'-ep16'],S=out['S-s'+seed+'-ep16'];gate[seed]={caps:S.bytes<=100000&&R.bytes<=100000,speed:S.medianMs<=1.15*D.medianMs&&R.medianMs<=1.15*D.medianMs,word:S.strictWordF1>=D.strictWordF1-.10,cutSafety:S.extra<=Math.min(D.extra,R.extra)&&S.miss<=Math.min(D.miss,R.miss),bce:S.weightedBCE<=D.weightedBCE+.020,mechanism:S.strictWordF1>=R.strictWordF1+.10||(S.bytes<=.95*D.bytes&&S.strictWordF1>=R.strictWordF1)}};
const r={scope:'exact historical FIT only; no independent or official score',results:out,totalParity,totalGaps,gate,pass:Object.values(gate).every(g=>Object.values(g).every(Boolean))};fs.writeFileSync('result-aggregate.json',JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(r));
