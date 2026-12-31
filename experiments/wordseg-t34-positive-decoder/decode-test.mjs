import fs from 'node:fs';
import {createExpertModel}from '../arena-t25-nodict-contrast/package/runtime.mjs';
import {runs} from '../arena-t25-nodict-contrast/package/base/features.mjs';
import {other}from '../arena-t25-nodict-contrast/package/base/rules.mjs';
import {learnedPost}from '../arena-t25-nodict-contrast/package/learned-abbr.mjs';
import {wordness} from './wordness.mjs';
const p=new URL('../arena-t25-nodict-contrast/package/',import.meta.url),read=f=>fs.readFileSync(new URL(f,p)),cfg=JSON.parse(read('result.json'));
const m=createExpertModel(cfg,read('experts.bin'),read('router.bin'),JSON.parse(read('base/result.json')),read('base/weights.bin'));
const rows=fs.readFileSync(new URL('../t18-repair-data/dev.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
function lattice(s){
 const {z,delta}=m.boundary(s),n=s.length,mar=new Float64Array(n+1),legal=[0];
 for(let i=1;i<n;i++){mar[i]=z[i]+cfg.lambda*delta[i]-cfg.threshold;if(Number.isFinite(mar[i]))legal.push(i);}legal.push(n);mar[n]=0;
 // Preserve baseline long segment edges, even if a word is longer than 20.
 const base=[0,...legal.slice(1,-1).filter(i=>mar[i]>0),n],baseNext=new Map(base.slice(0,-1).map((a,i)=>[a,base[i+1]])),edges=new Map;
 for(let a=0;a<legal.length-1;a++){let i=legal[a],e=[];for(let b=a+1;b<legal.length;b++){let j=legal[b];if(j-i>20)break;let w=wordness(s.slice(i,j));e.push({j,w,margin:mar[j]})}
 const j=baseNext.get(i);if(j!==undefined&&!e.some(x=>x.j===j))e.push({j,w:wordness(s.slice(i,j)),margin:mar[j]});if(!e.length)e.push({j:legal[a+1],w:wordness(s.slice(i,legal[a+1])),margin:mar[legal[a+1]]});edges.set(i,e)}
 return{s,n,legal,edges};
}
const profiles=rows.map(r=>({r,baseline:m.tokenize(r.text),parts:runs(r.text).map(q=>q.thai?{thai:true,l:lattice(q.text)}:{thai:false,t:other(q.text,{name:'mixed'})})}));
function decode(l,idx,lambda){
 const {s,n,legal,edges}=l;const dp=new Float64Array(n+1).fill(-Infinity),next=new Int32Array(n);dp[n]=0;
 for(let a=legal.length-2;a>=0;a--){let i=legal[a];for(const e of edges.get(i)){let v=e.margin+lambda*e.w[idx]+dp[e.j];if(v>dp[i]||v===dp[i]&&e.j>next[i]){dp[i]=v;next[i]=e.j}}}
 let out=[];for(let i=0;i<n;){let j=next[i];if(j<=i)throw Error('broken');out.push(s.slice(i,j));i=j}return out
}
function tok(p,idx,lambda){if(!lambda)return p.baseline;let o=[];for(const q of p.parts){if(q.thai)o.push(...decode(q.l,idx,lambda));else o.push(...q.t)}return /[.ฯ]/u.test(p.r.text)?learnedPost(o):o}
function spans(ts){let a=0,S=new Set;for(const t of ts){if(t.trim())S.add(a+':'+(a+t.length));a+=t.length}return S}
function evalArm(pp,idx,lambda){
 const by={},res={n:0,matched:0,pred:0,gold:0,exact:0,changed:0};for(const p of pp){const pred=tok(p,idx,lambda);if(pred.join('')!==p.r.text)throw Error('roundtrip');const P=spans(pred),G=spans(p.r.tokens);const x=[...P].filter(v=>G.has(v)).length;const a=by[p.r.source]??=[0,0,0];a[0]+=x;a[1]+=P.size;a[2]+=G.size;res.n++;res.matched+=x;res.pred+=P.size;res.gold+=G.size;res.exact+=+(x===P.size&&x===G.size);res.changed+=+(JSON.stringify(pred)!==JSON.stringify(p.baseline))}
 let v=Object.values(by);return {...res,micro:2*res.matched/(res.pred+res.gold),macro:v.reduce((s,[a,b,c])=>s+2*a/(b+c),0)/v.length}
}
const split=r=>parseInt(r.r.textSha256.slice(0,2),16)&1,fit=profiles.filter(r=>split(r)===0),held=profiles.filter(r=>split(r)===1);
const base={kind:'base',index:0,lambda:0,fit:evalArm(fit,0,0)};let arms=[base];
for(let i=0;i<2;i++)for(const lambda of [.025,.05,.1,.2,.4,.8])arms.push({kind:i===0?'positiveWordLikelihood':'originMixtureLikelihood',index:i,lambda,fit:evalArm(fit,i,lambda)});
arms.sort((a,b)=>b.fit.macro-a.fit.macro||b.fit.micro-a.fit.micro);
const winner=arms[0],raw=arms.find(a=>a.kind==='positiveWordLikelihood'),type=arms.find(a=>a.kind==='originMixtureLikelihood');
const result={winner:{...winner,held:evalArm(held,winner.index,winner.lambda)},baseline:{...base,held:evalArm(held,0,0)},bestPositiveFit:{...raw,held:evalArm(held,raw.index,raw.lambda)},bestOriginFit:{...type,held:evalArm(held,type.index,type.lambda)},allFit:arms,scope:'Frozen T25 boundary margins + packed positive-word abstract Markov raw likelihood and origin mixture likelihood; penalties fixed by separate T26 merge-vs-split fit, candidate DP, fit-only selected lambda, 165 fit/174 held. No benchmark. Geometry candidate score prior, not full deployable speed optimization.'};
fs.writeFileSync(new URL('decoder-aggregate.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
