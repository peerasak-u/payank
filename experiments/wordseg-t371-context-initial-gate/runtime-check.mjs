import fs from 'node:fs';import crypto from 'node:crypto';import{performance}from 'node:perf_hooks';import{gatedInitials}from './gate.mjs';
const A=fs.readFileSync('../T370-marker-training-consensus/accepted-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json'));
const V=[];for(let k=0;k<3;k++){const base=await import('../T342-seed-soup/packages/rounded-new-f'+k+'/runtime.mjs'),packed=await import('./packages/f'+k+'/runtime.mjs'),plain=await import('./plain/f'+k+'/runtime.mjs'),raw=fs.readFileSync('fold'+k+'-gate-private.bin'),asset=fs.readFileSync('packages/f'+k+'/initial-gate.bin');if(!raw.equals(asset))throw Error('gate bytes parity');
 const cfg={scale:raw.readFloatLE(1024),bias:raw.readFloatLE(1028)},w=new Int8Array(raw.buffer,raw.byteOffset,1024);V.push({base,packed,plain,cfg,w})}
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});let checks=0;
function verify(m,text){const b=m.base.tokenize(text),expected=gatedInitials(text,b,m.cfg,m.w),x=m.packed.tokenize(text),y=m.plain.tokenize(text);
 if(JSON.stringify(x)!==JSON.stringify(y)||JSON.stringify(x)!==JSON.stringify(expected)||x.join('')!==text)throw Error('parity/roundtrip');
 const legal=new Set([...seg.segment(text)].map(x=>x.index)),cuts=new Set([0]);let at=0;for(const t of b){at+=t.length;cuts.add(at)}at=0;for(const t of x){if(!cuts.has(at)||at&&!legal.has(at)||/\s/u.test(t)&&!/^\s+$/u.test(t))throw Error('new cut/EGC/whitespace');at+=t.length}
 checks++;
}
function index(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T371-family-v1:'+id).digest('hex'))%3n)}
for(const r of A)verify(V[index(r.pairFamily)],r.text);
// Train-complement raw speed sample, NOT original held outer scoring. No labels or score used.
const seq=rows.filter((_,i)=>fold[i]!==0).slice(0,100).map(r=>r.text);
for(const r of seq)verify(V[0],r);
const M=V[0],speed=[[],[]];for(let round=-5;round<15;round++)for(const arm of (round%2?[1,0]:[0,1])){const m=arm?M.packed:M.base,t=performance.now();for(const s of seq)if(m.tokenize(s).join('')!==s)throw Error('roundtrip');if(round>=0)speed[arm].push(performance.now()-t)}
const med=speed.map(a=>a.sort((a,b)=>a-b)[7]),out={scope:'Actual rejected gate packaging/parity on T370 same synthetic diagnostic rows and 100 original fold0 train-complement raw texts; no original held scoring.',checks,tokenMismatches:0,rawSpeedRows:100,mediansMS:med,ratio:med[1]/med[0]};fs.writeFileSync('runtime-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
