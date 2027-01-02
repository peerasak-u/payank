import fs from 'node:fs';import {createModel} from '../T274-width-oof/runtime-20/runtime.mjs';import {initialSpans,protectInitials} from './shape.mjs';import {performance} from 'node:perf_hooks';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const models=[];
for(let k=0;k<3;k++){
 let f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),w=new Int8Array(b.buffer,b.byteOffset,b.length),cfg=JSON.parse(fs.readFileSync(f+'-config.json'));
 models.push({base:createModel(cfg,w),packed:await import('./packages/f'+k+'/runtime.mjs'),plain:await import('./plain/f'+k+'/runtime.mjs')});
}
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
const groups={},seg=new Intl.Segmenter('th',{granularity:'grapheme'});let n=0,allChanged=0,strictChanged=0,tokenChecks=0,shapes=0,shapeExactGold=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i],m=models[k],b=m.base.tokenize(r.text),p=m.packed.tokenize(r.text),q=m.plain.tokenize(r.text);
 if(JSON.stringify(p)!==JSON.stringify(q)||JSON.stringify(p)!==JSON.stringify(protectInitials(r.text,b)))throw Error('package parity');tokenChecks++;
 if(p.join('')!==r.text)throw Error('roundtrip');
 const legal=new Set([...seg.segment(r.text)].map(x=>x.index));let at=0;for(const t of p){if(at&&(!legal.has(at)||/[เแโใไ]$/u.test(r.text.slice(0,at))||/^[ัิีึืฺุู็่้๊๋์ํ๎]/u.test(r.text.slice(at))))throw Error('illegal boundary');if(/\s/u.test(t)&&!/^[\s]+$/u.test(t))throw Error('whitespace');at+=t.length}
 const changed=JSON.stringify(p)!==JSON.stringify(b);allChanged+=changed;
 if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 n++;strictChanged+=changed;const g=spans(r.tokens),long=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(k,t)),shape=new Set(initialSpans(r.text).map(x=>x.join(':'))),abbr=g.filter(([x])=>shape.has(x));shapes+=shape.size;shapeExactGold+=abbr.length;const z=groups[roots[i]]??=[[0,0,0,0,0,0,0],[0,0,0,0,0,0,0]];
 for(const [a,t]of [[0,b],[1,p]]){const ps=new Set(spans(t).map(x=>x[0])),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,long.filter(([x])=>ps.has(x)).length,long.length,abbr.filter(([x])=>ps.has(x)).length,abbr.length];for(let j=0;j<c.length;j++)z[a][j]+=c[j]}
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups,strictChanged,allChanged,tokenChecks,shapes,shapeExactGold}));console.log({n,strictChanged,allChanged,tokenChecks,shapes,shapeExactGold});
// Fixed first 100 fold0 rows (regardless punctuation), compare both actual packed loaders.
const base=await import('../T342-seed-soup/packages/rounded-new-f0/runtime.mjs'),newm=models[0].packed,seq=rows.filter((_,i)=>fold[i]===0).slice(0,100).map(r=>r.text);
const speed=[[],[]];for(let round=-5;round<15;round++)for(const arm of (round%2?[1,0]:[0,1])){const m=arm?newm:base,t=performance.now();for(const s of seq)if(m.tokenize(s).join('')!==s)throw Error('speed roundtrip');if(round>=0)speed[arm].push(performance.now()-t)}
const med=speed.map(a=>a.sort((a,b)=>a-b)[7]);fs.writeFileSync('speed-aggregate.json',JSON.stringify({texts:seq.length,mediansMS:med,ratio:med[1]/med[0]},null,2)+'\n');
