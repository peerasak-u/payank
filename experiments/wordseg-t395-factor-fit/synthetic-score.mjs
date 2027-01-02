import fs from'node:fs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{createModel as normal}from '../T342-seed-soup/runtime-rounded/runtime.mjs';import{factorRoute,markerArcs}from './route.mjs';import{routeArcs as controlRoute}from './control-route.mjs';
const rows=fs.readFileSync('../T394-factor-support-extension/combined-consensus-private.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.pool!=='T389');
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(f+'-config.json')),w=new Int8Array(b.buffer,b.byteOffset,b.length);
 function gate(arm,width){const G=fs.readFileSync(arm+'-f'+k+'-gate-private.bin');return{w:new Int8Array(G.buffer,G.byteOffset,width),scale:G.readFloatLE(width),bias:G.readFloatLE(width+4)}}
 return{base:normal(c,w),traced:createModel(c,w),S:gate('sep',1024),A:gate('attach',1024),C:gate('control',2048)}});
function spans(t){let a=0;return t.map(x=>{let b=a+x.length,p=[a,b];a=b;return p})}
function outside(t,a,b){return spans(t).filter(([i,j])=>j<=a||i>=b).map(x=>x.join(':'))}
function has(t,a,b){return spans(t).some(([i,j])=>i===a&&j===b)}
function tokenSet(t){return new Set(spans(t).map(x=>x.join(':')))}
function expected(q){return q.label===1?[[q.start,q.end]]:q.label===0?[[q.start,q.end-1],[q.end-1,q.end]]:[]}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),byFold=[{},{},{}],byPool={T392:{},T394:{}},total={},groups={},routes={};
for(const r of rows){const k=r.fold,m=models[k],f=r.f,a=f.s,b=f.e,y=f.y,t=r.text,z=trace(m.traced,t),base=m.base.tokenize(t);
 if(JSON.stringify(base)!==JSON.stringify(z.tokens))throw Error('trace/native mismatch');
 const fact=factorRoute(t,z,m.S,m.A),ctrl=controlRoute(t,z,{scale:m.C.scale,bias:m.C.bias},m.C.w),out=[base,ctrl.tokens,fact.tokens];
 for(const p of out.slice(1)){if(p.join('')!==t||JSON.stringify(outside(p,a,b))!==JSON.stringify(outside(base,a,b)))throw Error('outside/roundtrip');
 const legal=new Set([...seg.segment(t)].map(x=>x.index)),pre=new Set([0,...spans(z.pre).map(x=>x[1])]);let at=0;for(const x of p){if(at&&(!legal.has(at)||!pre.has(at))||/\s/u.test(x)&&!/^\s+$/u.test(x))throw Error('legal/precut');at+=x.length}}
 const exact=!!y||f.attachment.every(q=>q.label!==null),g=y?[[a,b]]:f.attachment.flatMap(expected),gs=new Set(g.map(x=>x.join(':'))),sets=out.map(tokenSet);
 const arcs=markerArcs(z,t,a,b),wholeBase=has(base,a,b),reachable=exact&&!y&&wholeBase&&arcs.every((q,j)=>f.attachment[j].label===1?!!q.attach:!!q.stem&&!!q.dot);
 const eligibleFP=!y&&wholeBase;
 const plan=fact.plans.find(p=>p.s===a&&p.e===b)?.action||'native';routes[plan]=(routes[plan]||0)+1;
 const arr=out.map((x,j)=>{const inside=spans(x).filter(([i,k])=>i>=a&&k<=b).map(x=>x.join(':')),s=sets[j];let A0=0,A1=0,A0n=0,A1n=0;
   for(const q of f.attachment)if(q.label!==null){const ok=expected(q).every(x=>s.has(x.join(':')));if(q.label){A1n++;A1+=ok}else{A0n++;A0+=ok}}
   return{tp:exact?[...gs].filter(x=>s.has(x)).length:0,pred:exact?inside.length:0,gold:exact?gs.size:0,whole:+s.has(a+':'+b),A0,A1,A0n,A1n,interKnown:f.inter.length,interCorrect:f.inter.filter(q=>spans(x).some(([u,v])=>v===q.at)===(q.label===1)).length}
 });
 const gg=groups[r.coarsestGroup]??={poolData:{},all:Array.from({length:3},()=>[0,0,0])};const gp=gg.poolData[r.pool]??=Array.from({length:3},()=>[0,0,0]);
 for(let j=0;j<3;j++)for(let h=0;h<3;h++){const v=Object.values(arr[j])[h];gg.all[j][h]+=v;gp[j][h]+=v}
 for(const s of [total,byFold[k],byPool[r.pool]]){
  s.rows=(s.rows||0)+1;s.positives=(s.positives||0)+y;s.negatives=(s.negatives||0)+1-y;s.exactRows=(s.exactRows||0)+exact;s.exactKnownReachableFP=(s.exactKnownReachableFP||0)+reachable;s.nativeFP=(s.nativeFP||0)+eligibleFP;s.exactKnownFP=(s.exactKnownFP||0)+(eligibleFP&&exact);s.unknownMarkerUnits=(s.unknownMarkerUnits||0)+f.attachment.filter(q=>q.label===null).length;s.A0UnreachableUnits=(s.A0UnreachableUnits||0)+f.attachment.filter((q,j)=>q.label===0&&!(arcs[j].stem&&arcs[j].dot)).length;
  s.arms??=Array.from({length:3},()=>({tp:0,pred:0,gold:0,positiveWhole:0,negativeWhole:0,A0:0,A1:0,A0n:0,A1n:0,interKnown:0,interCorrect:0,reachableFPRemoved:0,newFP:0,lostTP:0}));
  for(let j=0;j<3;j++){const v=s.arms[j],d=arr[j];for(const k of ['tp','pred','gold','A0','A1','A0n','A1n','interKnown','interCorrect'])v[k]+=d[k];v.positiveWhole+=y&&d.whole;v.negativeWhole+=!y&&d.whole;v.reachableFPRemoved+=reachable&&!d.whole;v.newFP+=!y&&d.whole&&!wholeBase;v.lostTP+=y&&wholeBase&&!d.whole}
 }
}
fs.writeFileSync('synthetic-counts-private.json',JSON.stringify({total,byFold,byPool,routes,groups}));console.log(JSON.stringify({total,byPool,routes},null,2))
