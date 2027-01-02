import fs from'node:fs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{createModel as normal}from '../T342-seed-soup/runtime-rounded/runtime.mjs';import{protectInitials}from '../T358-dotted-initial-shape/shape.mjs';import{routeArcs as localRoute}from '../T381-marker-premerge-routing/route.mjs';import{routeArcs as stageRoute}from './stage-route.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=[...read('../T381-marker-premerge-routing/eligible-exact-private.jsonl'),...read('../T383-context-range-consensus/eligible-exact-private.jsonl'),...read('../T387-stage-context-consensus/eligible-exact-private.jsonl')],mapping=JSON.parse(fs.readFileSync('pair-folds-private.json'));
function key(r){return r.pool+':'+r.cohort+':'+r.pairFamily}
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(f+'-config.json')),w=new Int8Array(b.buffer,b.byteOffset,b.length);
 const gates=['local','stage'].map(mode=>{const G=fs.readFileSync(mode+'-f'+k+'-gate-private.bin');return{cfg:{scale:G.readFloatLE(1024),bias:G.readFloatLE(1028)},w:new Int8Array(G.buffer,G.byteOffset,1024)}});
 return{base:normal(c,w),traced:createModel(c,w),gates}});
function spans(t){let a=0;return t.map(x=>{let b=a+x.length,p=[a,b];a=b;return p})}
function outside(t,a,b){return spans(t).filter(([i,j])=>j<=a||i>=b).map(x=>x.join(':'))}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),byFold=[{},{},{}],byPool={T370:{},T374:{},T383:{},T387:{}},total={},groups={},routes=[{},{}];
for(const r of rows){const k=mapping[key(r)].fold,m=models[k],a=r.targetStart,b=r.targetEnd,y=+r.targetWhole,t=r.text,z=trace(m.traced,t),base=m.base.tokenize(t);
 if(JSON.stringify(base)!==JSON.stringify(z.tokens))throw Error('native trace parity');
 const result=[localRoute,stageRoute].map((func,j)=>func(t,z,m.gates[j].cfg,m.gates[j].w)),rule=protectInitials(t,base);
 for(const p of result.map(o=>o.tokens)){if(p.join('')!==t||JSON.stringify(outside(p,a,b))!==JSON.stringify(outside(base,a,b)))throw Error('outside/roundtrip');
 const legal=new Set([...seg.segment(t)].map(x=>x.index)),pre=new Set([0,...spans(z.pre).map(x=>x[1])]);let at=0;for(const x of p){if(at&&(!legal.has(at)||!pre.has(at))||/\s/u.test(x)&&!/^\s+$/u.test(x))throw Error('legal/precut');at+=x.length}}
 const g0=t.slice(a,b),gTokens=y?[g0]:g0.match(/[ก-ฮ]{1,2}\./gu),g=new Set();let at=a;for(const x of gTokens){g.add(at+':'+(at+x.length));at+=x.length}
 const arr=[base,rule,...result.map(o=>o.tokens)].map(x=>{const inside=spans(x).filter(([i,j])=>i>=a&&j<=b).map(x=>x.join(':')),set=new Set(inside);return{tp:[...g].filter(x=>set.has(x)).length,pred:inside.length,gold:g.size,whole:+set.has(a+':'+b)}});
 const plans=result.map(o=>o.plans.find(x=>x.a===a&&x.b===b)?.kind||'native');for(let j=0;j<2;j++)routes[j][plans[j]]=(routes[j][plans[j]]||0)+1;
 const group=groups[mapping[key(r)].group]??={pool:r.pool,counts:Array.from({length:4},()=>[0,0,0])};if(group.pool!==r.pool)throw Error('mixed pool group: revise aggregation without splitting groups');
 for(let j=0;j<4;j++)for(let h=0;h<3;h++)group.counts[j][h]+=Object.values(arr[j])[h];
 for(const s of [total,byFold[k],byPool[r.pool]]){
  s.rows=(s.rows||0)+1;s.positives=(s.positives||0)+y;s.negatives=(s.negatives||0)+1-y;
  s.arms??=Array.from({length:4},()=>({tp:0,pred:0,gold:0,positiveWhole:0,negativeWhole:0,negativeMarkerTP:0,negativeMarkerGold:0}));
  for(let j=0;j<4;j++){const v=s.arms[j];v.tp+=arr[j].tp;v.pred+=arr[j].pred;v.gold+=arr[j].gold;v.positiveWhole+=y&&arr[j].whole;v.negativeWhole+=!y&&arr[j].whole;v.negativeMarkerTP+=!y&&arr[j].tp;v.negativeMarkerGold+=!y&&arr[j].gold}
  s.route??=[{newNegativeWhole:0,lostTrueWhole:0,negativeRouting:0,negativeCorrect:0,positiveRouting:0,positiveCorrect:0},{newNegativeWhole:0,lostTrueWhole:0,negativeRouting:0,negativeCorrect:0,positiveRouting:0,positiveCorrect:0}];
  for(let j=0;j<2;j++){const c=s.route[j],arm=j+2,plan=plans[j];c.newNegativeWhole+=!y&&arr[arm].whole&&!arr[0].whole;c.lostTrueWhole+=y&&arr[0].whole&&!arr[arm].whole;c.negativeRouting+=plan==='markers';c.negativeCorrect+=plan==='markers'&&!y;c.positiveRouting+=plan==='whole';c.positiveCorrect+=plan==='whole'&&y}
 }
}
fs.writeFileSync('synthetic-counts-private.json',JSON.stringify({total,byFold,byPool,routes,groups}));console.log({total,byFold,byPool,routes})
