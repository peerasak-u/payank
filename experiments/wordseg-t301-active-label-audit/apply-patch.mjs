import fs from 'node:fs';import crypto from 'node:crypto';import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),rows=read('../rebuild/v13-private.jsonl'),map=new Map([...read('../T298-targeted-active-label-audit/selection-map-private.jsonl'),...read('../T300-active-label-scale/selection-map-private.jsonl'),...read('selection-map-private.jsonl')].map(r=>[r.index,r])),q=JSON.parse(fs.readFileSync('corrections-private.json')),patch=new Map(),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function cuts(t){let at=0,s=new Set([0]);for(const x of t){at+=x.length;s.add(at)}return s}
function tokens(text,cs){let a=0,out=[];for(const b of [...cs].sort((x,y)=>x-y)){if(b>a)out.push(text.slice(a,b));a=b}if(a!==text.length)throw Error('end');return out}
for(const c of q){const o=map.get(c.index);if(!o||o.row!==c.row||o.originalCut!==c.old||c.new===c.old||patch.has(c.row))throw Error('patch identity');patch.set(c.row,{...c,target:o.targetUTF16})}
let changes=0,maskedLong=0;
for(const [i,p]of patch){const r=rows[i],s=cuts(r.tokens),l=cuts(r.longTokens);const at=p.target,egc=new Set([...seg.segment(r.text)].map(q=>q.index));egc.add(r.text.length);if(!egc.has(at)||!legal(r.text,at)||+(s.has(at))!==p.old||at===0||at===r.text.length)throw Error('invalid');
 if(p.new===1)s.add(at);else{s.delete(at);if(l.has(at)){l.delete(at);r.longMaskPositions=[...new Set([...(r.longMaskPositions||[]),at])].sort((a,b)=>a-b);maskedLong++}}
 for(const x of l)if(!s.has(x))throw Error('nest');r.tokens=tokens(r.text,s);r.longTokens=tokens(r.text,l);if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');
 // Existing serialized SHORT/LONG text forms may be strings or arrays; preserve shape and sync to token arrays.
 if(typeof r.short==='string')r.short=r.tokens.join('|');else if(Array.isArray(r.short))r.short=r.tokens.slice();
 if(typeof r.long==='string')r.long=r.longTokens.join('|');else if(Array.isArray(r.long))r.long=r.longTokens.slice();
 r.targetReview={experiment:'T298/T300/T301',targetUTF16:at,originalShortCut:p.old,newShortCut:p.new,reviewers:'two independent high-confidence target-only consensus',longAnnotation:'unchanged unless nesting requires masked position'};
 changes++;
}
const out={scope:'Private proposed curated v16 cumulative S-only patch, not replacement or model promotion. Full original rows preserved except cumulative independently reviewed target boundaries and nested LONG mask if required.',rows:rows.length,changedRows:changes,maskedLongPositions:maskedLong};
fs.writeFileSync('v16-candidate-private.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('patch-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
