import fs from 'node:fs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const lines=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json')),split=JSON.parse(fs.readFileSync('cert-split-private.json')),readiness=JSON.parse(fs.readFileSync('readiness-aggregate.json'));if(!readiness.pass||!JSON.parse(fs.readFileSync('selection-aggregate.json')).pass||!JSON.parse(fs.readFileSync('native-target-aggregate.json')).pass)throw Error('gate');const scope=split.flatMap((d,fold)=>['fit','cert'].flatMap(role=>d[role].map(i=>({i,root:roots[i],fold,cert:role==='cert'})))),allowed=new Set(scope.map(x=>x.i)),rows=lines.map((v,i)=>allowed.has(i)?JSON.parse(v):null);
const pol=['6101','7103','rounded'],arms=['D','I','J','N'],lev=[-127,-80,-48,-24,0,16,32,64],thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function dense(stem){const b=fs.readFileSync(stem+'.bin'),c=JSON.parse(fs.readFileSync(stem+'.json')),l=new Int8Array(b.buffer,b.byteOffset,8);if(c.bits!==20||!lev.every((x,i)=>x===l[i])||b.length!==8+(1<<20))throw Error('checkpoint');delete c.bits;c.threshold=-.3;return{w:Int8Array.from(b.subarray(8),i=>l[i]),c}}
function rounded(a,b){if(a.c.scale!==b.c.scale)throw Error('scale');const table=new Int8Array(383);for(let z=-254;z<=128;z++)table[z+254]=lev.slice().sort((x,y)=>Math.abs(z-2*x)-Math.abs(z-2*y)||Math.abs(x)-Math.abs(y)||x-y)[0];return{w:Int8Array.from(a.w,(x,i)=>table[x+b.w[i]+254]),c:{scale:a.c.scale,bias:(a.c.bias+b.c.bias)/2,threshold:-.3}}}
const models=pol.map(()=>[0,1,2].map(()=>[]));
for(let k=0;k<3;k++)for(const a of arms){
 const s=[6101,7103].map(seed=>dense(a+'-f'+k+'-s'+seed+'-ep4')),r=rounded(s[0],s[1]);for(let pi=0;pi<3;pi++){const x=pi<2?s[pi]:r;models[pi][k].push({...x,model:createModel(x.c,x.w),scoreChecks:0,tokenChecks:0});}
}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const totals=pol.map(()=>[0,1,2].map(()=>arms.map(()=>Array(9).fill(0)))),groups={},pools=[];
for(let k=0;k<3;k++){
 const fit=scope.filter(r=>r.fold!==k&&!r.cert),held=scope.filter(r=>r.fold===k&&r.cert&&![...(rows[r.i].maskPositions||[]),...(rows[r.i].shortMaskPositions||[]),...(rows[r.i].longMaskPositions||[])].length);
 const tr=new Set(fit.map(x=>x.root));if(held.some(x=>tr.has(x.root)))throw Error('leakage');
 const unionRaw=fit.map(x=>rows[x.i].text.normalize('NFC')).join('\0'),cache=new Map();
 function novel(t){const n=t.normalize('NFC');if(!cache.has(n))cache.set(n,!unionRaw.includes(n));return cache.get(n);}
 for(const x of held){
  const r=rows[x.i],g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens),long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(t));
  const root=groups[x.root]??=pol.map(()=>arms.map(()=>Array(9).fill(0)));
  const fby=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
  for(let pi=0;pi<3;pi++)for(let ai=0;ai<4;ai++){
   const mm=models[pi][k][ai],p=mm.model.tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');mm.tokenChecks++;
   for(const run of fby){const z=mm.model.boundary(run.text);if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal');for(const {t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=mm.w[f[j]];if(z[t]!==Math.fround(sum*mm.c.scale+mm.c.bias))throw Error('score parity');mm.scoreChecks++;}}
   const ps=new Set(spans(p).map(v=>v[0])),pc=cuts(p);
   const v=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
   for(let j=0;j<v.length;j++){root[pi][ai][j]+=v[j];totals[pi][k][ai][j]+=v[j]}
  }
 }
 pools.push({outerExcluded:k,strictRows:held.length,roots:new Set(held.map(x=>x.root)).size});if(held.length!==readiness.certPools[k].strictRows||totals[2][k][2][4]!==readiness.certPools[k].longRawOOV)throw Error('cert scope mismatch');
}
fs.writeFileSync('certificate-counts-private.json',JSON.stringify({groups,totals,pools,pol,arms,parity:models.map(x=>x.map(y=>y.map(z=>({scoreChecks:z.scoreChecks,tokenChecks:z.tokenChecks}))))}),{flag:'wx'});
console.log(JSON.stringify(pools));
