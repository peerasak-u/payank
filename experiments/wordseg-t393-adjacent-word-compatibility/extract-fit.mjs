import fs from 'node:fs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
import {build} from '../T315-word-shape-lattice/lattice.mjs';
import {graph,preferences} from './head.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const gate=JSON.parse(fs.readFileSync('oracle-aggregate.json'));if(!gate.allGatesPass)throw Error('oracle gate failed');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const policy=['6101','7103','rounded'];
const models=policy.map(tag=>[0,1,2].map(k=>{const raw=fs.readFileSync('source'+k+'-'+tag+'-dense-private.bin'),cfg=JSON.parse(fs.readFileSync('source'+k+'-'+tag+'-config.json'));return createModel(cfg,new Int8Array(raw.buffer,raw.byteOffset,raw.length))}));
const stats=policy.map(tag=>[0,1,2].map(k=>({f:fs.openSync('fit-'+tag+'-outer'+k+'-private.jsonl','w'),rows:0,arcs:0,comparisons:0,positives:0,fitFolds:[0,0,0],scoreFolds:[0,0,0],graphChecks:0})));
function goldset(tokens){let at=0,s=new Set();for(const t of tokens){if(t.trim())s.add(at+':'+(at+t.length));at+=t.length}return s}
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(r.partition!=='train'||r.tokens.join('')!==r.text)throw Error('train row');
 if(/[.ฯ]/u.test(r.text)||[...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 const g=goldset(r.tokens),rs=runs(r.text).filter(v=>v.thai);
 for(let fit=0;fit<3;fit++)if(fit!==k){
  let outer=3-fit-k;if(outer===fit||outer===k)throw Error('nested leak');
  for(let pi=0;pi<policy.length;pi++){
   const q=stats[pi][outer],m=models[pi][fit],arcs=[],pairs=[];
   for(const run of rs){
    const z=m.boundary(run.text),G=graph(z,run.text),ref=build(z,run.text);
    const signature=x=>x.edges.map(es=>es.map(e=>[e.a,e.b,e.base]));
    if(JSON.stringify(signature(G))!==JSON.stringify(signature(ref))||JSON.stringify(G.baseline)!==JSON.stringify(ref.baseline))throw Error('exact T315 graph parity');q.graphChecks++;
    const off=arcs.length;for(const a of G.arcs)arcs.push([a.left,a.right]);
    for(const p of preferences(G,g,run.start)){pairs.push({...p,preferred:p.preferred.map(v=>v+off),other:p.other.map(v=>v+off)})}
   }
   q.rows++;q.arcs+=arcs.length;q.comparisons+=pairs.length;q.positives+=pairs.filter(p=>p.positive).length;q.fitFolds[fit]++;q.scoreFolds[k]++;
   fs.writeSync(q.f,JSON.stringify({root:roots[i],arcs,pairs})+'\n');
  }
 }
}
for(let pi=0;pi<policy.length;pi++)for(let k=0;k<3;k++){const q=stats[pi][k];fs.closeSync(q.f);delete q.f;if(q.fitFolds[k]||q.scoreFolds[k])throw Error('outer leak')}
fs.writeFileSync('fit-data-aggregate.json',JSON.stringify({scope:'Frozen local 3-baseline-arc windows, <=32 exact graph paths, matching positive and harmful preferences, exact T315 graph parity, train-only nested calibration.',policy,stats},null,2)+'\n');console.log(stats.map(a=>a.map(q=>[q.rows,q.arcs,q.comparisons,q.positives])));
