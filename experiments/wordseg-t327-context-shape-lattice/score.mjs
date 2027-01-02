import fs from 'node:fs';import {createModel} from './runtime-adapter.mjs';import {decode} from './lattice.mjs';
const R='../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/';
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){const c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
const fit=JSON.parse(fs.readFileSync('arc-model-aggregate.json')),seeds=fit.seeds,groups={},stats=seeds.map(()=>[0,1,2].map(()=>['shape','context'].map(arm=>({arm,arcs:0,runs:0,changedRuns:0,changedRows:0,addedCuts:0,removedCuts:0}))));
let allow=false,rowChanged=false,current;
const models=seeds.map((s,si)=>[0,1,2].map(k=>{let f='../T274-width-oof/b18-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;if(cfg.bits!==18)throw Error('wrong baseline');
 const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return [createModel(cfg,w,null),...fit.fit[si][k].arms.map((arm,ai)=>createModel(cfg,w,(base,start,text)=>{
 if(!allow)return base;
 const ctx=ai===1?current[si].get(start):null;if(ai===1&&(!ctx||ctx.length!==base.length))throw Error('context alignment');
 const d=decode(base,text,arm.weights,arm.bias,ctx),alt=new Set(d.cut),orig=new Set(d.baseline);
 const m=stats[si][k][ai];let add=0,remove=0;for(let i=1;i<base.length;i++){if(!Number.isFinite(base[i]))continue;const was=orig.has(i),now=alt.has(i);if(was!==now){add+=now;remove+=was;base[i]=cfg.threshold+(now?1:-1)}}
 m.arcs+=d.arcCount;m.runs++;m.addedCuts+=add;m.removedCuts+=remove;m.changedRuns+=+(add+remove>0);
 rowChanged ||= add+remove>0;return base;
 }))]}));
const logits=seeds.map(s=>[0,1,2].map(k=>{let b=fs.readFileSync('../T323-neural-capacity/fit'+k+'-s'+s+'-oof-logits-private.f32');if(b.length!==F.length*4)throw Error('logit shape');return new Float32Array(b.buffer,b.byteOffset,b.length/4)}));
let n=0,idx=0;for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){idx+=RN[i];continue;}
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>[0,1,2].map(()=>[0,0,0,0,0]));
 allow=!/[.ฯ]/u.test(r.text);current=seeds.map(()=>new Map());let before=idx;
 for(const run of runs(r.text)){if(!run.thai)continue;const a=seeds.map(()=>new Float32Array(run.text.length).fill(NaN));
  for(const {t}of features(run.text)){if(F[idx]!==k)throw Error('fold');for(let j=0;j<seeds.length;j++)a[j][t]=logits[j][k][idx];idx++;}
  for(let j=0;j<seeds.length;j++)current[j].set(run.start,a[j]);
 }
 if(idx-before!==RN[i])throw Error('coverage');
 for(let si=0;si<seeds.length;si++)for(let arm=0;arm<3;arm++){
  rowChanged=false;const p=models[si][k][arm].tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');if(rowChanged){if(arm===0)throw Error('baseline changed');stats[si][k][arm-1].changedRows++;}
  const ss=spans(p),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
 }
}
if(idx!==F.length)throw Error('coverage');fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('selection-aggregate.json',JSON.stringify({seeds,stats},null,2)+'\n');console.log('strict rows',n,'clusters',Object.keys(groups).length);
