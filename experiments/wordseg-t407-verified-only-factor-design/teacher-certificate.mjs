import fs from 'node:fs';
import {createModel as decoder} from './teacher-decoder/runtime.mjs';
import {createModel as native} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),data=JSON.parse(fs.readFileSync('cert-split-private.jsonl'));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,arms=['independent','factor'];
const sigmoid=z=>1/(1+Math.exp(-Math.max(-15,Math.min(15,z))));
function loadHead(name){const b=fs.readFileSync(name+'.bin'),c=JSON.parse(fs.readFileSync(name+'.json'));if(b.length!==65541||c.bits!==18)throw Error('checkpoint');const lev=new Int8Array(b.buffer,b.byteOffset,4),w=new Int8Array(1<<18);for(let i=0;i<w.length;i++)w[i]=lev[(b[4+(i>>>2)]>>((i&3)*2))&3];return {w,c}}
function z(h,f){let sum=0;for(let i=0;i<31;i++)sum+=h.w[f[i]&((1<<18)-1)];return Math.fround(sum*h.c.scale+h.c.bias)}
const models=[],natives=[];
for(let j=0;j<3;j++){
 const ss=[];
 for(const a of arms){
  const l=loadHead(a+'-s'+j+'-L-ep2'),q=loadHead(a+'-s'+j+'-Q-ep2');
  const cb=text=>{let scores=new Float32Array(text.length).fill(-Infinity);for(const {t,f}of features(text)){let zq=z(q,f);if(a==='independent')scores[t]=zq;else {let pl=sigmoid(z(l,f)),pq=sigmoid(zq),ps=Math.max(1e-9,Math.min(1-1e-9,pl+(1-pl)*pq));scores[t]=Math.log(ps/(1-ps));}}return scores;};
  ss.push({model:decoder({threshold:-.3},cb),boundary:cb,l,q});
  if(a==='independent'){let w=new Int8Array(1<<20);for(let k=0;k<4;k++)w.set(q.w,k*(1<<18));natives.push(native({scale:q.c.scale,bias:q.c.bias,threshold:-.3},w));}
 }
 models.push(ss);
}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const src=data.map(x=>({raw:x.train.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(j,t){t=t.normalize('NFC');const c=src[j];if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
const totals=[0,1,2].map(()=>arms.map(()=>Array(9).fill(0))),groups={},poolRows=[],parity={tokens:0,legalScores:0};
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 let support=0;
 for(const j of rest){
  const trainRoots=new Set(data[j].train.map(i=>roots[i]));
  let seen=0;
  for(const i of held){
   if(trainRoots.has(roots[i])||fold[i]===k)throw Error('certificate leakage');
   const r=rows[i],g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens),oo=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(j,t));
   const rr=groups[roots[i]]??=arms.map(()=>Array(9).fill(0));
   const independent=models[j][0].model.tokenize(r.text),nativeTok=natives[j].tokenize(r.text);
   if(JSON.stringify(independent)!==JSON.stringify(nativeTok))throw Error('native decoder parity');
   parity.tokens++;
   for(const run of runs(r.text))if(run.thai){const a=models[j][0].boundary(run.text),b=natives[j].boundary(run.text);if(a.length!==b.length||!a.every((x,p)=>x===b[p]))throw Error('native boundary parity');parity.legalScores+=a.filter(Number.isFinite).length;}
   for(let ai=0;ai<2;ai++){
    const p=ai?models[j][ai].model.tokenize(r.text):independent;if(p.join('')!==r.text)throw Error('reconstruction');
    const ps=new Set(spans(p).map(x=>x[0])),pc=cuts(p);
    const c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,oo.filter(([x])=>ps.has(x)).length,oo.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
    for(let n=0;n<c.length;n++){rr[ai][n]+=c[n];totals[k][ai][n]+=c[n]}
   }
   seen++;
  }
  support+=seen;
 }
 poolRows.push({k,certificateRowPredictions:support,strictUniqueRows:held.length});
}
fs.writeFileSync('teacher-cert-counts-private.json',JSON.stringify({groups,totals,poolRows,parity}));
console.log(JSON.stringify({poolRows,parity}));
