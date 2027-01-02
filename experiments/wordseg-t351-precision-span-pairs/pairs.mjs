import fs from 'node:fs';import {createModel} from '../T274-width-oof/runtime-18/runtime.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const p='../rebuild/',raw=fs.readFileSync(p+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),F=fs.readFileSync(p+'folds-private.u8'),RF=JSON.parse(fs.readFileSync(p+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(p+'row-counts-private.json')),roots=JSON.parse(fs.readFileSync(p+'group-roots-private.json')),rows=fs.readFileSync(p+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const groups=new Map;for(let i=0;i<roots.length;i++){if(groups.has(roots[i])&&groups.get(roots[i])!==RF[i])throw Error('root split');groups.set(roots[i],RF[i]);}
const local=Array.from({length:3},(_,k)=>{let n=0;const a=new Int32Array(F.length).fill(-1);for(let i=0;i<F.length;i++)if(F[i]!==k)a[i]=n++;return a;});
const samples=Array.from({length:3},(_,k)=>{const b=fs.readFileSync('../T289-balanced-span-hardness/fold'+k+'-spans-private.u32'),a=new Uint32Array(b.buffer,b.byteOffset,b.length/4),q=[],map=new Map,ids=JSON.parse(fs.readFileSync('fold'+k+'-identities-private.json'));for(let i=0;i<a.length;){const n=a[i++],z=[...a.slice(i,i+n)];i+=n;const {row,a:x,b:y}=ids[q.length],key=row+':'+x+':'+y;if(map.has(key))throw Error('repeat sample identity');map.set(key,q.length);q.push({z,found:false,negative:null});}return{q,map};});
const teacher=Array.from({length:3},(_,k)=>Array.from({length:3},(_,score)=>{if(score===k)return null;const fit=3-k-score;if(fit===k||fit===score)throw Error('inner leak');const f='../T278-nested-distill-oof/outer'+k+'-inner'+fit+'-ep2',b=fs.readFileSync(f+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,4),q=new Int8Array(1<<18),cfg=JSON.parse(fs.readFileSync(f+'.json'));if(cfg.bits!==18||b.length!==65541)throw Error('teacher bytes');for(let i=0;i<q.length;i++)q[i]=lev[(b[4+(i>>2)]>>((i&3)*2))&3];cfg.threshold=-.3;return createModel(cfg,q);}));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const spans=t=>{let i=0;return t.map(x=>({a:i,b:i+=x.length,thai:thai.test(x)}))},cuts=t=>{let i=0,s=new Set([0]);for(const x of t){i+=x.length;s.add(i)}return s;};
const agg=Array.from({length:3},(_,k)=>({fold:k,positives:samples[k].q.length,matched:0,falseEligible:0,falseNoTrainableMismatch:0,negativePositions:0,positivePositions:0,negativeCutMismatch:0,negativeJoinMismatch:0,teacherRows:0}));
let idx=0;
for(let ri=0;ri<rows.length;ri++){
 const r=rows[ri],start=idx,fold=RF[ri];if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('source');
 const S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),gold=spans(r.tokens),goldSet=new Set(gold.map(v=>v.a+':'+v.b)),rr=[];
 for(const run of runs(r.text)){if(!run.thai)continue;const legal=new Set([run.start,run.end]),tr=new Map;
  for(const {t,f} of features(run.text)){const at=run.start+t;legal.add(at);if(mask.has(at))continue;if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('matrix');for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('feature');tr.set(at,idx++);}
  rr.push({run,legal,tr});
 }
 if(idx-start!==RN[ri])throw Error('count');
 for(let k=0;k<3;k++){if(k===fold)continue;const sample=samples[k],st=agg[k],pred=teacher[k][fold].tokenize(r.text);if(pred.join('')!==r.text)throw Error('teacher RT');st.teacherRows++;
  const ps=spans(pred),pos=[],neg=[];
  for(const {run,legal,tr} of rr){
   const get=(v)=>{if(!v.thai||v.a<run.start||v.b>run.end||!legal.has(v.a)||!legal.has(v.b))return null;const at=[...legal].filter(x=>x>=v.a&&x<=v.b&&x!==run.start&&x!==run.end).sort((a,b)=>a-b);if(!at.length||!at.every(x=>tr.has(x)))return null;const z=at.map(x=>local[k][tr.get(x)]),y=at.map(x=>+(x===v.a||x===v.b));if(z.some(x=>x<0))throw Error('outer position');return{z,y,at};};
   for(const g of gold){const q=get(g);if(!q)continue;const id=sample.map.get(ri+':'+g.a+':'+g.b);if(id===undefined)continue;const s=sample.q[id];if(s.found||s.z.join(',')!==q.z.join(',')||q.at.some((x,j)=>q.y[j]!==+S.has(x)))throw Error('sample mapping');s.found=true;st.positivePositions+=q.z.length;pos.push({...g,id});}
   for(const v of ps){if(goldSet.has(v.a+':'+v.b))continue;const q=get(v);if(!q)continue;const mism=q.at.map((x,j)=>q.y[j]!==+S.has(x));if(!mism.some(Boolean)){st.falseNoTrainableMismatch++;continue;}neg.push({...v,...q,mism,used:false});st.falseEligible++;}
  }
  // Stable original global sampling order, overlap-first, deterministic geometry tie.
  pos.sort((a,b)=>a.id-b.id);
  for(const g of pos){const options=neg.filter(v=>!v.used&&Math.min(v.b,g.b)>Math.max(v.a,g.a));options.sort((a,b)=>(Math.min(b.b,g.b)-Math.max(b.a,g.a))-(Math.min(a.b,g.b)-Math.max(a.a,g.a))||a.a-b.a||a.b-b.b);if(!options.length)continue;const v=options[0];v.used=true;sample.q[g.id].negative=v.z.map((x,j)=>2*x+v.y[j]);st.matched++;st.negativePositions+=v.z.length;for(let j=0;j<v.y.length;j++)if(v.mism[j])st[v.y[j]?'negativeCutMismatch':'negativeJoinMismatch']++;}
 }
}
if(idx!==F.length)throw Error('coverage');
for(let k=0;k<3;k++){const q=samples[k].q;if(q.some(s=>!s.found))throw Error('unmapped positive');const v=[],unpaired=[];for(const s of q){const z=s.negative??[];v.push(z.length,...z);unpaired.push(0);}fs.writeFileSync('fold'+k+'-negative-private.u32',Buffer.from(Uint32Array.from(v).buffer));fs.writeFileSync('fold'+k+'-unpaired-private.u32',Buffer.from(Uint32Array.from(unpaired).buffer));}
fs.writeFileSync('prepare-aggregate.json',JSON.stringify({exactFeatureReplay:true,trueInnerOOF:true,outerExcluded:true,rows:rows.length,folds:agg},null,2)+'\n');console.log(agg);
