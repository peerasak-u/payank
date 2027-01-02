import fs from 'node:fs';import{performance}from 'node:perf_hooks';import{routeArcs}from './route.mjs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
const A=fs.readFileSync('eligible-exact-private.jsonl','utf8').trim().split('\n').map(JSON.parse),mapping=JSON.parse(fs.readFileSync('../T373-paired-marker-margin/pair-folds-private.json'));
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json'));
const V=[];for(let k=0;k<3;k++){const d='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(d+'-weights-private.bin'),q=JSON.parse(fs.readFileSync(d+'-config.json')),v=new Int8Array(b.buffer,b.byteOffset,b.length);
 const base=await import('../T342-seed-soup/packages/rounded-new-f'+k+'/runtime.mjs'),packed=await import('./packages/f'+k+'/runtime.mjs'),plain=await import('./plain/f'+k+'/runtime.mjs'),raw=fs.readFileSync('fold'+k+'-gate-private.bin'),asset=fs.readFileSync('packages/f'+k+'/marker-gate.bin');if(!raw.equals(asset))throw Error('gate bytes parity');
 const cfg={scale:raw.readFloatLE(1024),bias:raw.readFloatLE(1028)},w=new Int8Array(raw.buffer,raw.byteOffset,1024);V.push({base,packed,plain,cfg,w,trace:createModel(q,v)})}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});let checks=0;
function outside(t,shapes){let a=0,s=[];for(const x of t){let b=a+x.length;if(!shapes.some(([u,v])=>a>=u&&b<=v))s.push([a,b]);a=b}return s}
function verify(m,text){const traceObj=trace(m.trace,text),b=m.base.tokenize(text),expected=routeArcs(text,traceObj,m.cfg,m.w).tokens,x=m.packed.tokenize(text),y=m.plain.tokenize(text);
 if(JSON.stringify(b)!==JSON.stringify(traceObj.tokens)||JSON.stringify(x)!==JSON.stringify(y)||JSON.stringify(x)!==JSON.stringify(expected)||x.join('')!==text)throw Error('parity/roundtrip');
 const legal=new Set([...seg.segment(text)].map(x=>x.index)),cuts=new Set([0]);let at=0;for(const t of traceObj.pre){at+=t.length;cuts.add(at)}at=0;for(const t of x){if(!cuts.has(at)||at&&!legal.has(at)||/\s/u.test(t)&&!/^\s+$/u.test(t))throw Error('new non-pre cut/EGC/whitespace');at+=t.length}
 if(JSON.stringify(outside(b,initialSpans(text)))!==JSON.stringify(outside(x,initialSpans(text))))throw Error('outside-span changes');
 checks++;
}
for(const r of A)verify(V[mapping[r.pool+':'+r.cohort+':'+r.pairFamily]],r.text);
// Train-complement raw speed sample, not original held scoring.
const seq=rows.filter((_,i)=>fold[i]!==0).slice(0,100).map(r=>r.text);
for(const t of seq)verify(V[0],t);
const M=V[0],speed=[[],[]];for(let round=-5;round<15;round++)for(const arm of (round%2?[1,0]:[0,1])){const m=arm?M.packed:M.base,t=performance.now();for(const s of seq)if(m.tokenize(s).join('')!==s)throw Error('roundtrip');if(round>=0)speed[arm].push(performance.now()-t)}
const med=speed.map(a=>a.sort((a,b)=>a-b)[7]),out={scope:'Rejected gate actual package parity on same synthetic cases and 100 original fold0 train-complement raw texts; no original held scoring.',checks,tokenMismatches:0,outsideSpanMismatches:0,rawSpeedRows:100,mediansMS:med,ratio:med[1]/med[0]};fs.writeFileSync('runtime-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
