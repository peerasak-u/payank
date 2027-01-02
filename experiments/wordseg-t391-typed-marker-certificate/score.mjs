import fs from'node:fs';import crypto from'node:crypto';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{createModel as normal}from '../T342-seed-soup/runtime-rounded/runtime.mjs';import{route,reachable}from'./route.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const old=[...read('../T381-marker-premerge-routing/eligible-exact-private.jsonl'),...read('../T383-context-range-consensus/eligible-exact-private.jsonl'),...read('../T387-stage-context-consensus/eligible-exact-private.jsonl')],fresh=read('../T389-hybrid-context-consensus/eligible-exact-private.jsonl'),rows=[...old,...fresh];
const mapping=JSON.parse(fs.readFileSync('../T385-stage-token-context/pair-folds-private.json')),byCode=new Map(),pairs=new Map(),seen=new Set();
const key=r=>r.pool+':'+r.cohort+':'+r.pairFamily,code=r=>r.text.slice(r.targetStart,r.targetEnd),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const r of old){const a=code(r),v=mapping[key(r)];if(!v)throw Error('old mapping');if(byCode.has(a)&&byCode.get(a).group!==v.group)throw Error('old linked groups conflict');byCode.set(a,v)}
for(const r of fresh){const a=code(r),k=key(r);let v=byCode.get(a);if(!v){v={group:k,fold:Number(BigInt('0x'+hash('T391-fresh:'+k))%3n)};byCode.set(a,v)}if(mapping[k]&&mapping[k].group!==v.group)throw Error('fresh pair conflict');mapping[k]=v}
for(const r of rows){if(seen.has(r.text))throw Error('duplicate raw');seen.add(r.text);const q=pairs.get(key(r))??[];q.push(r);pairs.set(key(r),q)}
for(const q of pairs.values())if(q.length!==2||q[0].targetWhole===q[1].targetWhole||code(q[0])!==code(q[1]))throw Error('invalid pair');
if(old.length!==460)throw Error('old count');
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(f+'-config.json')),w=new Int8Array(b.buffer,b.byteOffset,b.length);return{base:normal(c,w),traced:createModel(c,w)}});
function spans(t){let at=0;return t.map(x=>{let a=at;at+=x.length;return[a,at]})}
function outside(t,a,b){return spans(t).filter(([i,j])=>j<=a||i>=b).map(x=>x.join(':'))}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),total={},byFold=[{},{},{}],byPool={},groups={},privateRows=[];
for(const r of rows){const {fold:k,group}=mapping[key(r)],m=models[k],t=r.text,a=r.targetStart,b=r.targetEnd,y=+r.targetWhole,z=trace(m.traced,t),base=m.base.tokenize(t);
 if(JSON.stringify(base)!==JSON.stringify(z.tokens))throw Error('trace parity');
 const result=route(t,z),p=result.tokens;if(p.join('')!==t||JSON.stringify(outside(p,a,b))!==JSON.stringify(outside(base,a,b)))throw Error('outside/roundtrip');
 const legal=new Set([...seg.segment(t)].map(x=>x.index)),pre=new Set([0,...spans(z.pre).map(x=>x[1])]);let at=0;for(const x of p){if(at&&(!legal.has(at)||!pre.has(at))||/\s/u.test(x)&&!/^\s+$/u.test(x))throw Error('legal pretoken');at+=x.length}
 if(result.plans.some(o=>o.a!==a||o.b!==b))throw Error('wrong span');
 const gt=y?[code(r)]:code(r).match(/[ก-ฮ]{1,2}\./gu),g=new Set();at=a;for(const x of gt){g.add(at+':'+(at+x.length));at+=x.length}
 const stats=[base,p].map(v=>{const inside=spans(v).filter(([i,j])=>i>=a&&j<=b).map(x=>x.join(':')),set=new Set(inside),tp=[...g].filter(x=>set.has(x)).length;return{tp,pred:inside.length,gold:g.size,whole:+set.has(a+':'+b),exact:tp===g.size&&inside.length===g.size}});
 const reach=reachable(z,t,a,b),plan=result.plans[0]?.kind??'native',q=groups[group]??={pools:new Set(),counts:[[0,0,0],[0,0,0]],freshCounts:[[0,0,0],[0,0,0]]};q.pools.add(r.pool);
 const isFresh=r.pool==='T389';for(let j=0;j<2;j++)for(let h=0;h<3;h++){const v=Object.values(stats[j])[h];q.counts[j][h]+=v;if(isFresh)q.freshCounts[j][h]+=v;}
 const subs=[total,byFold[k],byPool[r.pool]??={}];
 for(const s of subs){s.rows=(s.rows||0)+1;s.positive=(s.positive||0)+y;s.negative=(s.negative||0)+1-y;s.reason??={};s.reason[result.reason]=(s.reason[result.reason]??0)+1;s.typed??={};s.typed[plan]=(s.typed[plan]??0)+1;
  s.arms??=Array.from({length:2},()=>({tp:0,pred:0,gold:0,positiveWhole:0,negativeWhole:0,negativeMarkerTP:0,negativeMarkerGold:0,exactNegative:0}));
  for(let j=0;j<2;j++){const v=s.arms[j],x=stats[j];v.tp+=x.tp;v.pred+=x.pred;v.gold+=x.gold;v.positiveWhole+=y&&x.whole;v.negativeWhole+=!y&&x.whole;v.negativeMarkerTP+=!y&&x.tp;v.negativeMarkerGold+=!y&&x.gold;v.exactNegative+=!y&&x.exact;}
  s.reachableFP=(s.reachableFP||0)+(!y&&stats[0].whole&&reach);s.allNativeFP=(s.allNativeFP||0)+(!y&&stats[0].whole);s.fixedReachableFP=(s.fixedReachableFP||0)+(!y&&stats[0].whole&&reach&&!stats[1].whole);
  s.newFP=(s.newFP||0)+(!y&&!stats[0].whole&&stats[1].whole);s.lostTrue=(s.lostTrue||0)+(y&&stats[0].whole&&!stats[1].whole);
  s.lostExactMarker=(s.lostExactMarker||0)+(!y&&stats[0].exact&&!stats[1].exact);
 }
 privateRows.push({id:r.id,fold:k,group,pool:r.pool,y,reachable:reach,reason:result.reason,kind:plan,counts:stats});
}
for(const q of Object.values(groups))q.pools=[...q.pools];
fs.writeFileSync('group-counts-private.json',JSON.stringify(groups));fs.writeFileSync('row-diagnostics-private.jsonl',privateRows.map(r=>JSON.stringify(r)).join('\n')+'\n');
fs.writeFileSync('result-counts-aggregate.json',JSON.stringify({total,byPool,byFold,pairs:pairs.size,groups:Object.keys(groups).length,oldRows:old.length,freshRows:fresh.length},null,2)+'\n');console.log({total,byPool});
