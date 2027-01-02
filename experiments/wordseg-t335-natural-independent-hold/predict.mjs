import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const rows=fs.readFileSync('held-references-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse);
const seeds=[6101,7103],arms=['base','repeat','new'],variants=['T330-natural-manual-short','T331-natural-prior-balanced','T332-natural-nested-distill'];
function m(v,k,s,a){
 const path=a==='base'?(v.startsWith('T332')?'../T278-nested-distill-oof/weighted':'../T274-width-oof/b20'):'../'+v+'/'+a;
 const f=path+'-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))
}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push(at+':'+(at+t.length));at+=t.length}return a;}
const models=variants.map(v=>seeds.map(s=>[0,1,2].map(k=>arms.map(a=>m(v,k,s,a)))));let out=[];
for(const r of rows){
 const gold=[spans(r.A),spans(r.B)],c=variants.map((v,vi)=>seeds.map((s,si)=>[0,1,2].map(k=>arms.map((a,ai)=>{
 const tok=models[vi][si][k][ai].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const pred=new Set(spans(tok));
 return gold.map(g=>[g.filter(x=>pred.has(x)).length,pred.size,g.length]);
 }))));
 out.push({id:r.id,source:r.source,strict:r.strict,c});
}
fs.writeFileSync('counts-private.json',JSON.stringify({variants,seeds,arms,rows:out}));console.log('scored',out.length,'rows')
