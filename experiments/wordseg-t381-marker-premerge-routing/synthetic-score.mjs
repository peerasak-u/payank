import fs from 'node:fs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{createModel as normal}from '../T342-seed-soup/runtime-rounded/runtime.mjs';import{protectInitials}from '../T358-dotted-initial-shape/shape.mjs';import{routeArcs}from './route.mjs';
const rows=fs.readFileSync('eligible-exact-private.jsonl','utf8').trim().split('\n').map(JSON.parse),mapping=JSON.parse(fs.readFileSync('../T373-paired-marker-margin/pair-folds-private.json'));
function key(r){return r.pool+':'+r.cohort+':'+r.pairFamily}
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(f+'-config.json')),w=new Int8Array(b.buffer,b.byteOffset,b.length),G=fs.readFileSync('fold'+k+'-gate-private.bin');return{base:normal(c,w),traced:createModel(c,w),cfg:{scale:G.readFloatLE(1024),bias:G.readFloatLE(1028)},w:new Int8Array(G.buffer,G.byteOffset,1024)}});
function spans(t){let a=0;return t.map(x=>{let b=a+x.length,p=[a,b];a=b;return p})}
function outside(t,a,b){return spans(t).filter(([i,j])=>j<=a||i>=b).map(x=>x.join(':'))}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),counts={},byFold=[{},{},{}],byPool={T370:{},T374:{}},total={},groups={},routes={};
for(const r of rows){const k=mapping[key(r)],m=models[k],a=r.targetStart,b=r.targetEnd,y=+r.targetWhole,t=r.text,z=trace(m.traced,t),base=m.base.tokenize(t);
 if(JSON.stringify(base)!==JSON.stringify(z.tokens))throw Error('native trace parity');
 const o=routeArcs(t,z,m.cfg,m.w),p=o.tokens,rule=protectInitials(t,base);
 if(p.join('')!==t||JSON.stringify(outside(p,a,b))!==JSON.stringify(outside(base,a,b)))throw Error('outside/roundtrip');
 const legal=new Set([...seg.segment(t)].map(x=>x.index));let at=0;for(const x of p){if(at&&!legal.has(at)||/\s/u.test(x)&&!/^\s+$/u.test(x))throw Error('legal');at+=x.length}
 const g0=t.slice(a,b),gTokens=y?[g0]:g0.match(/[ก-ฮ]{1,2}\./gu),g=new Set();at=a;for(const x of gTokens){g.add(at+':'+(at+x.length));at+=x.length}
 const arr=[base,rule,p].map(x=>{const inside=spans(x).filter(([i,j])=>i>=a&&j<=b).map(x=>x.join(':')),set=new Set(inside);return{tp:[...g].filter(x=>set.has(x)).length,pred:inside.length,gold:g.size,whole:+set.has(a+':'+b)}});
 const plan=o.plans.find(x=>x.a===a&&x.b===b)?.kind||'native';routes[plan]=(routes[plan]||0)+1;
 const group=groups[key(r)]??=Array.from({length:3},()=>[0,0,0]);
 for(let j=0;j<3;j++)for(let h=0;h<3;h++)group[j][h]+=Object.values(arr[j])[h];
 for(const s of [total,byFold[k],byPool[r.pool]]){
  s.rows=(s.rows||0)+1;s.positives=(s.positives||0)+y;s.negatives=(s.negatives||0)+1-y;
  s.arms??=Array.from({length:3},()=>({tp:0,pred:0,gold:0,positiveWhole:0,negativeWhole:0,negativeMarkerTP:0,negativeMarkerGold:0}));
  for(let j=0;j<3;j++){const v=s.arms[j];v.tp+=arr[j].tp;v.pred+=arr[j].pred;v.gold+=arr[j].gold;v.positiveWhole+=y&&arr[j].whole;v.negativeWhole+=!y&&arr[j].whole;v.negativeMarkerTP+=!y&&arr[j].tp;v.negativeMarkerGold+=!y&&arr[j].gold}
  s.newNegativeWhole=(s.newNegativeWhole||0)+(!y&&arr[2].whole&&!arr[0].whole);s.lostTrueWhole=(s.lostTrueWhole||0)+(y&&arr[0].whole&&!arr[2].whole);
  s.negativeRouting=(s.negativeRouting||0)+(plan==='markers');s.negativeCorrect=(s.negativeCorrect||0)+(plan==='markers'&&!y);s.positiveRouting=(s.positiveRouting||0)+(plan==='whole');s.positiveCorrect=(s.positiveCorrect||0)+(plan==='whole'&&y);
 }
}
fs.writeFileSync('synthetic-counts-private.json',JSON.stringify({total,byFold,byPool,routes,groups}));
console.log({total,byFold,byPool,routes});
