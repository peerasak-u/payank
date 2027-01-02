import fs from 'node:fs';const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const meta=new Map(read('../T333-natural-hold-train-source/eval-candidate-provenance-private.jsonl').map(r=>[r.id,r]));
const rows=[],agg={rows:0,valid:0,retained:0,unlocalized:0,strict:0,bySource:{}};
function validate(r,t){
 if(!r||!Array.isArray(r.shortTokens)||r.shortTokens.join('')!==t||r.shortTokens.some(x=>typeof x!=='string'||!x.length||x.trim()!==''&&x.trim()!==x||x.trim()!==''&&/\s/u.test(x)))throw Error('roundtrip whitespace');
 const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);let at=0;for(const x of r.shortTokens){at+=x.length;if(!egc.has(at)||at!==t.length&&!legal(t,at))throw Error('illegal cut')}
 const u=r.uncertaintyPositions;if(!Array.isArray(u)||new Set(u).size!==u.length||u.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('uncertainty');
 return r.confidence==='uncertain'&&!u.length
}
for(let b=0;b<3;b++){
 const raw=read('raw-b'+b+'.jsonl'),A=new Map(read('review-b'+b+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+b+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||raw.length!==B.size)throw Error('inventory');
 for(const r of raw){const a=A.get(r.id),bb=B.get(r.id),m=meta.get(r.id);if(!m||m.text!==r.text||!a||!bb)throw Error('identity');agg.rows++;
 const ua=validate(a,r.text),ub=validate(bb,r.text);agg.valid++;const q=agg.bySource[m.sourceFamily]??={rows:0,retained:0,strict:0,highA:0,highB:0,uncertainA:0,uncertainB:0};q.rows++;q.highA+=+(a.confidence==='high');q.highB+=+(bb.confidence==='high');q.uncertainA+=a.uncertaintyPositions.length;q.uncertainB+=bb.uncertaintyPositions.length;
 if(ua||ub){agg.unlocalized++;continue}
 const strict=a.confidence==='high'&&bb.confidence==='high'&&JSON.stringify(a.shortTokens)===JSON.stringify(bb.shortTokens);
 agg.retained++;q.retained++;agg.strict+=+strict;q.strict+=+strict;
 rows.push({id:r.id,text:r.text,source:m.sourceFamily,A:a.shortTokens,B:bb.shortTokens,strict});
 }
}
agg.strictGate=Object.values(agg.bySource).every(x=>x.strict>=10);
fs.writeFileSync('held-references-private.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('validation-aggregate.json',JSON.stringify(agg,null,2)+'\n');console.log(agg)
