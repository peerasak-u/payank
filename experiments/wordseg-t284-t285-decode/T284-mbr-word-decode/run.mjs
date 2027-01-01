import fs from 'node:fs';
import {mbrCuts} from './mbr.mjs';
const src=fs.readFileSync('../rebuild/plain-runtime-20.mjs','utf8');
const old='let t=n.boundary(l.text),a=0;for(let n=1;n<t.length;n++)t[n]>e.threshold&&(r.push(l.text.slice(a,n)),a=n);r.push(l.text.slice(a))';
const replacement='let t=n.boundary(l.text),a=0;for(const cut of mbrCuts(t,e.threshold)){r.push(l.text.slice(a,cut));a=cut}';
if(src.split(old).length!==2)throw Error('patch anchor');
const code=src.replace(old,replacement);const basePath=new URL('../rebuild/plain/b20-6101-ep4/runtime.mjs',import.meta.url).href;
const base=await import('../rebuild/packages/b20-6101-ep4/runtime.mjs');
// The plain code uses node:fs to load the same published abbreviation weights.
const {createModel:modified}=await import('data:text/javascript;base64,'+Buffer.from('const mbrCuts='+mbrCuts.toString()+';\n'+code.replaceAll('import.meta.url',JSON.stringify(basePath))).toString('base64'));
const {runs}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs');
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),root=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
function m(k,s){let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return [base.createModel(cfg,w),modified(cfg,w)]}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>m(k,s))),groups={},oracle=seeds.map(()=>({total:0,correct:0,blocked:0,splitOnly:0,mergeOnly:0,both:0,splitOnlyInterior1:0,splitOnlyInterior2:0}));let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>[[0,0,0,0,0],[0,0,0,0,0]]);
 for(let si=0;si<seeds.length;si++){
   const ms=models[si][k],o=oracle[si],legal=new Set();
   for(const run of runs(r.text)){if(!run.thai)continue;legal.add(run.start);legal.add(run.end);const z=ms[0].boundary(run.text);for(let j=1;j<z.length;j++)if(Number.isFinite(z[j]))legal.add(run.start+j)}
   for(let arm=0;arm<2;arm++){
     const tok=ms[arm].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const ss=spans(tok),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
     if(arm===0){const cuts=new Set([0]);let at=0;for(const t of tok){at+=t.length;cuts.add(at)}for(const [a,b] of long){o.total++;if(set.has(a+':'+b)){o.correct++;continue}if(!legal.has(a)||!legal.has(b)){o.blocked++;continue}let internal=0;for(let j=a+1;j<b;j++)internal+=cuts.has(j);const edge=cuts.has(a)&&cuts.has(b);if(edge&&internal){o.splitOnly++;if(internal===1)o.splitOnlyInterior1++;if(internal===2)o.splitOnlyInterior2++}else if(!edge&&internal)o.both++;else if(!edge)o.mergeOnly++;else throw Error('impossible')}}
   }
 }
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('oracle-aggregate.json',JSON.stringify({scope:'Own-source grouped OOF, strict zero-mask, raw-substring OOV long gold words',rows:n,oracle},null,2)+'\n');console.log(n,oracle);
