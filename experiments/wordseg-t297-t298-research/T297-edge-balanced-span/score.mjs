import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),root=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
function m(k,s){return ['../T278-nested-distill-oof/weighted','../T289-balanced-span-hardness/span','edge'].map(p=>{let f=p+'-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return createModel(cfg,w)})}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>m(k,s))),groups={};let n=0;
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]]);
 for(let si=0;si<seeds.length;si++)for(let arm=0;arm<3;arm++){
     const tok=models[si][k][arm].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');
     const ss=spans(tok),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
 }
}
fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));console.log(n);
