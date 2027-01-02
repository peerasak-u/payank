/** Entirely invented counts/opaque identifiers, no data or model files. */
import assert from 'node:assert/strict';import{createAccumulator,validateReceipt,aggregatePrivate,METRICS,DELTAS}from'./accumulator.mjs';
const c=(...v)=>Object.fromEntries(METRICS.map((k,i)=>[k,v[i]])),add=(...vs)=>c(...METRICS.map(k=>vs.reduce((s,v)=>s+v[k],0))),delta=(I,F)=>Object.fromEntries(DELTAS.map(k=>[k,F[k]-I[k]])),block=(blockKey,I,F,selected)=>({blockKey,I,F,delta:delta(I,F),selected}),geo={geometryVerified:true,nativeRoundtrip:true,legalVerified:true,pairedCountsVerified:true};
const b1=block('b1',c(1,2,2,0,1,1,1,1,1),c(2,2,2,1,1,1,1,0,0),true),b2=block('b2',c(0,1,2,0,1,0,1,0,1),c(1,2,2,0,1,1,1,0,0),false),fixed=c(2,3,4,0,1,1,1,1,2);
function row(sourceKey,rowKey,rootKey,poolKey,fixed,blocks){const I=add(fixed,...blocks.map(b=>b.I)),F=add(fixed,...blocks.map(b=>b.F)),R=add(fixed,...blocks.map(b=>b.selected?b.F:b.I));return{sourceKey,rowKey,rootKey,poolKey,fallback:'none',geometry:{...geo},baseline:{I,J:F,F,R},fixed,blocks};}
const A=row('s0','a','ra','p0',fixed,[b1,b2]),A2={...A,poolKey:'p1',blocks:[b2,b1]},B=row('s0','b','ra','p0',c(1,2,2,0,1,1,1,1,1),[]);B.fallback='dot_or_marker';B.baseline.J=c(2,2,2,1,1,1,1,0,0);
const C=row('s1','a','ra','p2',fixed,[block('b1',b1.I,b1.F,false)]),D=row('s1','d','rb','p2',c(1,1,1,0,0,1,1,0,0),[]);
const obs=[A,A2,B,C,D],expected=obs.map(({sourceKey,rowKey,rootKey,poolKey})=>({sourceKey,rowKey,rootKey,poolKey})),config={supportKey:'invented-v1',hasR:true,expected};
let tests=0,negative=0;function ok(fn){fn();tests++;}function reject(fn,p){assert.throws(fn,p);negative++;tests++;}
function build(o=obs,c=config){const a=createAccumulator(c);for(const x of o)a.addObservation(x);return a.finalize();}
const receipt=build(),summary=validateReceipt(receipt,config),p=aggregatePrivate(receipt,config);
ok(()=>assert.deepEqual(summary,{rows:4,observations:5,pools:3,roots:2,uniqueBlocks:3,blockOccurrences:5,fallbackRows:1,fallbackOccurrences:1,noDisagreementRows:1,noDisagreementOccurrences:1,hasR:true,exactAdditivity:true,sharedDecisionIdentity:true,completeExpectedMembership:true,pooledRootAndPoolParity:true}));
ok(()=>{for(const arm of ['I','J','F','R']){assert.deepEqual(p.pooled[arm],add(A.baseline[arm],A.baseline[arm],B.baseline[arm],C.baseline[arm],D.baseline[arm]));assert.deepEqual(p.pools.get('p0')[arm],add(A.baseline[arm],B.baseline[arm]));assert.deepEqual(p.pools.get('p1')[arm],A.baseline[arm]);assert.deepEqual(p.pools.get('p2')[arm],add(C.baseline[arm],D.baseline[arm]));assert.deepEqual(p.roots.get('ra')[arm],add(A.baseline[arm],A.baseline[arm],B.baseline[arm],C.baseline[arm]));assert.deepEqual(p.roots.get('rb')[arm],D.baseline[arm]);assert.deepEqual(p.rootPool.get(JSON.stringify(['ra','p0']))[arm],add(A.baseline[arm],B.baseline[arm]));}});
ok(()=>{assert.deepEqual(p.decisions.get(JSON.stringify(['s0','a','b1'])).poolKeys,['p0','p1']);assert.deepEqual(p.decisions.get(JSON.stringify(['s1','a','b1'])).poolKeys,['p2']);assert.equal(p.decisions.size,3);});
ok(()=>assert.deepEqual(build([D,C,B,A2,A],{...config,expected:[...expected].reverse()}),receipt));
ok(()=>{assert.ok(Object.isFrozen(receipt));assert.ok(Object.isFrozen(receipt.rows[0].blocks[0].delta));assert.throws(()=>receipt.rows[0].blocks[0].delta.tp=17,TypeError);});
ok(()=>{const x=obs.map(o=>{const v=structuredClone(o);delete v.baseline.R;for(const b of v.blocks)delete b.selected;return v;});const cfg={...config,hasR:false},r=build(x,cfg),s=validateReceipt(r,cfg);assert.equal(s.hasR,false);assert.deepEqual(Object.keys(aggregatePrivate(r,cfg).pooled),['I','J','F']);});
reject(()=>build(obs.slice(0,-1)),/missing expected/);
reject(()=>build([...obs,A]),/duplicate observed/);
reject(()=>{const a=createAccumulator(config);a.addObservation({...A,poolKey:'p999'});},/unexpected membership/);
reject(()=>{const a=createAccumulator(config);a.addObservation(A);const x=structuredClone(A2);x.blocks.find(b=>b.blockKey==='b1').selected=false;x.baseline.R=add(x.fixed,b1.I,b2.I);a.addObservation(x);},/repeated row payload differs/);
reject(()=>{const x=structuredClone(A);x.blocks[0].delta.longOOVTP=0;build([x,...obs.slice(1)]);},/F-I mismatch/);
reject(()=>{const x=structuredClone(A);x.blocks[0].F.longOOVGold=0;build([x,...obs.slice(1)]);},/impossible span|denominator/);
reject(()=>{const x=structuredClone(A);x.blocks[0].F.extra=1;x.blocks[0].delta.extra=0;build([x,...obs.slice(1)]);},/boundary\/token delta mismatch/);
reject(()=>{const x=structuredClone(A);x.fixed.pred++;build([x,...obs.slice(1)]);},/fixed\+blocks I/);
reject(()=>{const x=structuredClone(A);x.baseline.R.pred++;build([x,...obs.slice(1)]);},/fixed\+selected R/);
reject(()=>{const x=structuredClone(A);x.baseline.J={...x.baseline.J,pred:x.baseline.J.pred+1};build([x,...obs.slice(1)]);},/ordinary J\/F/);
reject(()=>{const x=structuredClone(A);x.fallback='dot_or_marker';build([x,...obs.slice(1)]);},/fallback has blocks/);
reject(()=>{const x=structuredClone(B);x.baseline.F.pred++;build([A,A2,x,C,D]);},/fallback I\/F/);
reject(()=>{const x=structuredClone(A);x.geometry.legalVerified=false;build([x,...obs.slice(1)]);},/unverified/);
reject(()=>{const x=structuredClone(A);x.blocks[1].blockKey=x.blocks[0].blockKey;build([x,...obs.slice(1)]);},/duplicate blockKey/);
reject(()=>{const x=structuredClone(A);x.rawText='never stored';build([x,...obs.slice(1)]);},/unexpected\/missing fields/);
reject(()=>{const x=structuredClone(A);x.baseline.I.tp=-1;build([x,...obs.slice(1)]);},/invalid\/overflow integer/);
reject(()=>{const x=structuredClone(A);x.baseline.I.tp=100;build([x,...obs.slice(1)]);},/impossible span/);
reject(()=>{const x=structuredClone(A);x.baseline.I.pred=1.5;build([x,...obs.slice(1)]);},/invalid\/overflow integer/);
reject(()=>createAccumulator({...config,expected:[...expected,expected[0]]}),/duplicate expected/);
reject(()=>createAccumulator({...config,expected:expected.map((x,i)=>i===3?{...x,rootKey:'newroot'}:x)}),/row root inconsistent/);
reject(()=>createAccumulator({...config,expected:expected.map((x,i)=>i===3?{...x,poolKey:'p0'}:x)}),/pool has multiple sources/);
reject(()=>validateReceipt(receipt,{...config,supportKey:'other'}),/support\/version mismatch/);
reject(()=>validateReceipt(receipt,{...config,expected:expected.slice(0,-1)}),/embedded manifest differs/);
reject(()=>validateReceipt({...receipt,rows:[...receipt.rows,receipt.rows[0]]},config),/duplicate stored row/);
reject(()=>{const x=structuredClone(receipt);x.rows[0].poolKeys.pop();validateReceipt(x,config);},/missing expected/);
reject(()=>{const x=structuredClone(receipt);x.rows[0].poolKeys.push(x.rows[0].poolKeys[0]);validateReceipt(x,config);},/bad stored pool memberships/);
reject(()=>{const x=structuredClone(A);x.rowKey='ก';build([x,...obs.slice(1)]);},/opaque ASCII/);
reject(()=>{const n=Number.MAX_SAFE_INTEGER,huge=c(n,n,n,0,0,0,0,0,0),x=row('s','a','r','p',huge,[]),y=row('s','b','r','p',huge,[]);build([x,y],{supportKey:'overflow',hasR:true,expected:[x,y].map(({sourceKey,rowKey,rootKey,poolKey})=>({sourceKey,rowKey,rootKey,poolKey}))});},/overflow/);
reject(()=>{const a=createAccumulator(config);for(const x of obs)a.addObservation(x);a.finalize();a.addObservation(A);},/already finalized/);
console.log(JSON.stringify({inventedOnly:true,tests,negativeTests:negative,validFixtures:tests-negative,fixtureShape:summary,privateStatsNotPrinted:true,noDataOrModelRead:true,allPassed:true},null,2));
