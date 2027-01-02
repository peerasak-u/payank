import fs from 'node:fs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
import {build} from '../T315-word-shape-lattice/lattice.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const policy=['6101','7103','rounded'],thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]===k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
const models=policy.map(tag=>[0,1,2].map(k=>{const raw=fs.readFileSync('source'+k+'-'+tag+'-dense-private.bin'),cfg=JSON.parse(fs.readFileSync('source'+k+'-'+tag+'-config.json')),w=new Int8Array(raw.buffer,raw.byteOffset,raw.length);if(w.length!==1<<20||cfg.threshold!==-.3)throw Error('model');return {cfg,w,model:createModel(cfg,w),scoreChecks:0,tokenChecks:0}}));
const stat=()=>({rows:0,roots:new Set(),base:[0,0,0,0,0],oracle:[0,0,0,0,0],internalSplitOOV:0,internalSplitOOVRecovered:0,internalSplitOOVRecoveredRoots:new Set(),missedCuts:0,missedCutsRecovered:0,missedCutsRecoveredRoots:new Set(),runs:0,arcs:0,maxIn:0,maxOut:0,changed:0,fitFolds:[0,0,0],scoreFolds:[0,0,0]});
const accum=policy.map(()=>[0,1,2].map(stat));
function spans(tokens){let at=0;const a=[];for(const t of tokens){if(t.trim())a.push({a:at,b:at+t.length,t,key:at+':'+(at+t.length)});at+=t.length}return a}
function cutset(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
function counts(tokens,g,oo){const s=new Set(spans(tokens).map(v=>v.key));return [g.reduce((n,v)=>n+s.has(v.key),0),s.size,g.length,oo.reduce((n,v)=>n+s.has(v.key),0),oo.length]}
function oracle(graph,g,start){
 const {nodes,edges}=graph,n=nodes.length,value=new Float64Array(n).fill(-Infinity),baseTie=new Int32Array(n).fill(-1),prev=new Int32Array(n).fill(-1);
 value[0]=0;baseTie[0]=0;
 for(let j=0;j<n-1;j++)if(Number.isFinite(value[j]))for(const e of edges[j]){
  const tp=g.has((start+e.a)+':'+(start+e.b)),v=value[j]+20*tp-9,tie=baseTie[j]+(+e.base);
  if(v>value[e.i]||(v===value[e.i]&&tie>baseTie[e.i])){value[e.i]=v;baseTie[e.i]=tie;prev[e.i]=j;}
 }
 let path=[];for(let j=n-1;j>0;j=prev[j]){if(prev[j]<0)throw Error('oracle path');path.push(nodes[j])}path.push(0);path.reverse();return path
}
function graphOracle(text,model,p,g,q,featuresByRun){
 const bc=cutset(p),dot=/[.ฯ]/u.test(text),chosen=new Set(bc);let changed=false;
 // exact direct score parity even on dot passthrough rows; graph only on eligible runs
 for(const run of featuresByRun){
  const z=model.model.boundary(run.text);
  if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal gap count');
  for(const {t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=model.w[f[j]];if(z[t]!==Math.fround(sum*model.cfg.scale+model.cfg.bias))throw Error('score parity');model.scoreChecks++;}
  if(dot)continue;
  const graph=build(z,run.text),start=run.start;
  const expected=graph.baseline.filter(v=>v>0&&v<run.text.length).map(v=>v+start),actual=[...bc].filter(v=>v>start&&v<start+run.text.length);
  if(expected.length!==actual.length||expected.some((v,j)=>v!==actual[j]))throw Error('baseline token parity');
  const incoming=new Int32Array(graph.nodes.length);
  for(const es of graph.edges)for(const e of es)incoming[e.i]++;
  const maxIn=Math.max(...incoming),maxOut=Math.max(...graph.edges.map(es=>es.length));if(maxIn>4||maxOut>4)throw Error('graph bound');
  q.maxIn=Math.max(q.maxIn,maxIn);q.maxOut=Math.max(q.maxOut,maxOut);q.runs++;q.arcs+=graph.edges.reduce((a,es)=>a+es.length,0);
  const path=oracle(graph,g,start),alt=new Set(path.filter(v=>v>0&&v<run.text.length).map(v=>v+start));
  for(const v of expected)if(!alt.has(v)){chosen.delete(v);changed=true}
  for(const v of alt)if(!chosen.has(v)){if(!Number.isFinite(z[v-start]))throw Error('illegal addition');chosen.add(v);changed=true}
 }
 const all=[0,...[...chosen].sort((a,b)=>a-b),text.length],tokens=all.slice(1).map((b,i)=>text.slice(all[i],b));
 if(tokens.join('')!==text||tokens.some(v=>!v))throw Error('oracle roundtrip');if(dot&&JSON.stringify(tokens)!==JSON.stringify(p))throw Error('dot passthrough');
 model.tokenChecks++;q.changed+=changed;return tokens
}
let rowsStrict=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(r.partition!=='train'||r.tokens.join('')!==r.text)throw Error('train row');
 if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 rowsStrict++;
 const g=spans(r.tokens),gset=new Set(g.map(v=>v.key)),gc=cutset(r.tokens);
 const featuresByRun=runs(r.text).filter(v=>v.thai).map(v=>({...v,features:[...features(v.text)]}));
 for(let fit=0;fit<3;fit++)if(fit!==k){
  const outer=3-fit-k;if(outer===fit||outer===k)throw Error('nested leakage');
  const oo=g.filter(v=>v.t.length>=7&&thai.test(v.t)&&novel(fit,v.t));
  for(let pi=0;pi<policy.length;pi++){
   const m=models[pi][fit],q=accum[pi][outer],p=m.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('base reconstruction');
   const o=graphOracle(r.text,m,p,gset,q,featuresByRun);
   q.rows++;q.roots.add(roots[i]);q.fitFolds[fit]++;q.scoreFolds[k]++;
   const a=counts(p,g,oo),b=counts(o,g,oo);for(let j=0;j<5;j++){q.base[j]+=a[j];q.oracle[j]+=b[j]}
   const bc=cutset(p),oc=cutset(o),os=new Set(spans(o).map(v=>v.key));
   for(const v of oo)if([...bc].some(c=>v.a<c&&c<v.b)){q.internalSplitOOV++;if(os.has(v.key)){q.internalSplitOOVRecovered++;q.internalSplitOOVRecoveredRoots.add(roots[i]);}}
   for(const c of gc)if(!bc.has(c)){q.missedCuts++;if(oc.has(c)){q.missedCutsRecovered++;q.missedCutsRecoveredRoots.add(roots[i]);}}
  }
 }
}
if(rowsStrict!==8445)throw Error('strict count '+rowsStrict);
const result=[];
const statWord=c=>200*c[0]/(c[1]+c[2]),statOOV=c=>100*c[3]/c[4];
for(let pi=0;pi<policy.length;pi++)for(let k=0;k<3;k++){
 const q=accum[pi][k];if(q.fitFolds[k]||q.scoreFolds[k])throw Error('pool outer leakage');
 const wordDelta=statWord(q.oracle)-statWord(q.base),oovDelta=statOOV(q.oracle)-statOOV(q.base),oovRecovery=q.internalSplitOOVRecovered/q.internalSplitOOV,missRecovery=q.missedCutsRecovered/q.missedCuts;
 const gate={word:wordDelta>=.30,oov:oovDelta>=1.5,internalSplitOOVRecovery:oovRecovery>=.10,missRecovery:missRecovery>=.05,internalSplitRoots:q.internalSplitOOVRecoveredRoots.size>=20,missRoots:q.missedCutsRecoveredRoots.size>=20};
 result.push({...q,roots:q.roots.size,internalSplitOOVRecoveredRoots:q.internalSplitOOVRecoveredRoots.size,missedCutsRecoveredRoots:q.missedCutsRecoveredRoots.size,policy:policy[pi],outerFoldExcluded:k,baseWord:statWord(q.base),oracleWord:statWord(q.oracle),wordDeltaPP:wordDelta,baseOOV:statOOV(q.base),oracleOOV:statOOV(q.oracle),oovDeltaPP:oovDelta,oovRecovery,missRecovery,gate,pass:Object.values(gate).every(Boolean)});
}
const output={scope:'Only train-source strict nested crossfit calibration pools. No actual outer incumbent predictions/labels scored, no separate held/official. Fixed T315 legal graph and U=2TP-.90pred oracle, dot/ฯ passthrough. OOV source-model training fold raw-substring absence as preregistered. Feasibility only, no fitting.',rowsStrict,calibrationPools:result,modelParity:models.flat().map(({scoreChecks,tokenChecks})=>({scoreChecks,tokenChecks})),allGatesPass:result.every(v=>v.pass)};
fs.writeFileSync('oracle-aggregate.json',JSON.stringify(output,null,2)+'\n');
console.log(result.map(v=>[v.policy,v.outerFoldExcluded,v.wordDeltaPP,v.oovDeltaPP,v.oovRecovery,v.missRecovery,v.pass]));console.log('allGatesPass',output.allGatesPass);
