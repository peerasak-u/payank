import fs from 'node:fs';
import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),raw=read('candidate-raw-private.jsonl'),A=new Map(read('combined-author-private.jsonl').map(r=>[r.id,r])),B=new Map(read('combined-review-private.jsonl').map(r=>[r.id,r])),meta=new Map(read('../T366-structural-fresh-eval/category-private.jsonl').map(r=>[r.id,r])),q=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
if(A.size!==raw.length||B.size!==raw.length||meta.size!==raw.length)throw Error('inventory');
const models=await Promise.all(['../../payank-restore-verification-T345/package/runtime.mjs','../../payank-restore-verification-T365/package/runtime.mjs'].map(p=>import(p)));
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function spans(t){let a=[],at=0;for(const s of t){if(s.trim())a.push(at+':'+(at+s.length));at+=s.length}return new Set(a);}
function validate(t,p){if(!Array.isArray(p)||p.join('')!==t||p.some(x=>typeof x!=='string'||!x.length||x.trim()!==''&&(x.trim()!==x||/\s/u.test(x))))throw Error('surface');
const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);let at=0;for(const x of p){at+=x.length;if(!egc.has(at)||at!==t.length&&!legal(t,at))throw Error('boundary')}return egc;}
function ref(t,r){if(!r)throw Error('missing');const egc=validate(t,r.shortTokens),u=r.uncertaintyPositions;if(!Array.isArray(u)||u.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||new Set(u).size!==u.length||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('unc');return {S:spans(r.shortTokens),u,unlocalized:r.confidence==='uncertain'&&!u.length,high:r.confidence==='high'};}
const stats={submitted:raw.length,valid:0,quarantinedOverlap:q.size,unlocalized:0,strict:0,byCategory:{}};let out=[];
for(const r of raw){const a=ref(r.text,A.get(r.id)),b=ref(r.text,B.get(r.id)),m=meta.get(r.id);stats.valid++;if(q.has(r.id))continue;if(a.unlocalized||b.unlocalized){stats.unlocalized++;continue;}
const strict=a.high&&b.high&&JSON.stringify(A.get(r.id).shortTokens)===JSON.stringify(B.get(r.id).shortTokens);stats.strict+=+strict;
const cat=stats.byCategory[m.category]??={rows:0,strict:0};cat.rows++;cat.strict+=+strict;
const c=models.map(m=>{const tok=m.tokenize(r.text);validate(r.text,tok);const p=spans(tok);return [a.S,b.S].map(g=>[[...g].filter(x=>p.has(x)).length,p.size,g.size]);});
out.push({category:m.category,subtype:m.subtype,strict,c});
}
fs.writeFileSync('counts-private.json',JSON.stringify({rows:out,arms:['T345','T365']}));fs.writeFileSync('validation-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
