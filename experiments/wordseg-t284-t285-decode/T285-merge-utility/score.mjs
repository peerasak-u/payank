import fs from 'node:fs';import {geometry,chooseCuts} from './merge.mjs';
const src=fs.readFileSync('../rebuild/plain-runtime-20.mjs','utf8');
const old='let t=n.boundary(l.text),a=0;for(let n=1;n<t.length;n++)t[n]>e.threshold&&(r.push(l.text.slice(a,n)),a=n);r.push(l.text.slice(a))';
const replacement='let z=n.boundary(l.text),a=0;if(/[.ฯ]/u.test(t)){for(let j=1;j<z.length;j++)z[j]>e.threshold&&(r.push(l.text.slice(a,j)),a=j);r.push(l.text.slice(a))}else{for(const cut of chooseCuts(l.text,z,e.threshold,e.tree)){r.push(l.text.slice(a,cut));a=cut}}';
if(src.split(old).length!==2)throw Error('patch anchor');
const basePath=new URL('../rebuild/plain/b20-6101-ep4/runtime.mjs',import.meta.url).href;
const {createModel}=await import('../rebuild/packages/b20-6101-ep4/runtime.mjs');
const patch='const geometry='+geometry.toString()+';const chooseCuts='+chooseCuts.toString()+';\n'+src.replace(old,replacement).replaceAll('import.meta.url',JSON.stringify(basePath));
const {createModel:modified}=await import('data:text/javascript;base64,'+Buffer.from(patch).toString('base64'));
const trees=[0,1,2].map(k=>JSON.parse(fs.readFileSync('outer'+k+'-tree.json')));
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),root=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
function m(k,s){let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return [createModel(cfg,w),modified({...cfg,tree:trees[k]},w)]}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>m(k,s))),groups={},merges=seeds.map(()=>[0,0,0]);let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>[[0,0,0,0,0],[0,0,0,0,0]]);
 for(let si=0;si<seeds.length;si++){
   const ms=models[si][k];let base;
   for(let arm=0;arm<2;arm++){
     const tok=ms[arm].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');
     if(!arm)base=tok;else{if(/[.ฯ]/u.test(r.text)&&JSON.stringify(base)!==JSON.stringify(tok))throw Error('punct parity');let removed=base.length-tok.length;if(removed<0)throw Error('merge count');merges[si][k]+=removed;const cuts=a=>{let p=0,s=new Set();for(const t of a){p+=t.length;s.add(p)}return s};const old=cuts(base);if([...cuts(tok)].some(x=>!old.has(x)))throw Error('new cut')}
     const ss=spans(tok),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
   }
 }
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('merge-aggregate.json',JSON.stringify({seeds,merges},null,2)+'\n');console.log(n,merges);
