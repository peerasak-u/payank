import fs from 'node:fs';import crypto from'node:crypto';const R=process.env.PAYANK_WORKDIR||process.cwd();
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),norm=t=>t.normalize('NFC').replace(/\s+/gu,'');
const base=read('../payank-t75-clean-broad-growth/clean-train-private.jsonl'),known=new Set(base.map(r=>norm(r.text))),all=new Set();
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s},hash=t=>crypto.createHash('sha256').update(t).digest('hex');
for(const [arm,D] of [['disagreement','../payank-t77-wiki-focus'],['rarity','../payank-t98-diverse-raw']]){
 fs.writeFileSync(arm+'-pool-private.u32',Buffer.alloc(0));const maps={};for(const side of ['a','b']){maps[side]=new Map();for(let i=1;i<=6;i++)for(const r of read(D+'/review-'+side+i+'.jsonl'))maps[side].set(r.reviewId,r)}
 const rows=read(D+'/quality-strict-train-private.jsonl');let n=0,meta=[],pool=[];
 for(const r of rows){if(r.partition!=='train'||r.source!=='wiki'||r.reviewStatus!=='exact'||r.maskPositions.length||r.shortMaskPositions.length||r.longMaskPositions.length||r.arm==='random')continue;
 const a=maps.a.get(r.id),b=maps.b.get(r.id);if(!(a?.confidence==='high'&&b?.confidence==='high'&&a.short===b.short&&a.long===b.long&&r.tokens.join('|')===a.short&&r.longTokens.join('|')===a.long))continue;
 const key=norm(r.text);if(known.has(key)||all.has(key))continue;all.add(key);
 if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text||hash(r.text)!==r.textSha256)throw Error('raw mismatch');
 const s=cuts(r.tokens),l=cuts(r.longTokens),x=[];for(const q of runs(r.text))if(q.thai)for(const{t,f}of features(q.text)){const p=q.start+t;const a=+s.has(p),b=+l.has(p);if(b>a)throw Error('nest');x.push(a,b,...f.slice(0,41));}
 if(x.length%43)throw Error('shape');let nrow=x.length/43;if(!nrow)continue;
 const length=Array.from(r.text).length,band=Math.min(4,Math.floor(length/40));meta.push({id:r.id,hash:r.textSha256,arm:r.arm,length,band,utf16:r.text.length,positions:nrow,offset:n});pool.push(r);n+=nrow;fs.appendFileSync(arm+'-pool-private.u32',Buffer.from(Uint32Array.from(x).buffer));
 }
 fs.writeFileSync(arm+'-pool-meta-private.json',JSON.stringify(meta));fs.writeFileSync(arm+'-pool-private.jsonl',pool.map(JSON.stringify).join('\n')+'\n');console.log(arm,meta.length,n)
}
