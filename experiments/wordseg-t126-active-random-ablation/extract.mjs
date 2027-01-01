/** Trusted S/L feature matrix, identical T114 contract. No weak labels or prior models. */
import fs from'node:fs';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||process.cwd();
const{runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const D='../payank-t116-active-correction',data=fs.readFileSync(D+'/quality-strict-train-private.jsonl','utf8').trim().split('\n').map(JSON.parse),rawMap=JSON.parse(fs.readFileSync(D+'/raw-map-private.json'));
const v11=fs.readFileSync('../payank-t103-long-lexical-growth/clean-train-private.jsonl','utf8').trim().split('\n').map(JSON.parse),norm=t=>t.normalize('NFC').replace(/\s+/gu,''),seen=new Set(v11.map(r=>norm(r.text)));
const fd=fs.openSync('candidates-private.u32','w'),buf=new Uint32Array(4096*43),meta=[];
let u=0,offset=0;
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};
for(const r of data){
 const m=rawMap[r.id];if(!m||m.arm!==r.arm||m.source!==r.source||m.rowIndex!==r.rowIndex||r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text||crypto.createHash('sha256').update(r.text).digest('hex')!==m.textSha256||seen.has(norm(r.text)))throw Error('row provenance or duplicate');
 seen.add(norm(r.text));
 const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 for(const x of l)if(!s.has(x))throw Error('non-nested');
 const info={id:r.id,arm:m.arm,source:m.source,band:m.lengthBand,chars:[...r.text].length,offset,positions:0,Spositive:0,Lpositive:0,legal:0,eitherMasked:0};
 for(const q of runs(r.text)){if(!q.thai)continue;for(const{t,f}of features(q.text)){const at=q.start+t;info.legal++;if(sm.has(at)||lm.has(at)){info.eitherMasked++;continue}const a=+s.has(at),b=+l.has(at);if(b>a)throw Error('non-nested trusted');info.positions++;info.Spositive+=a;info.Lpositive+=b;buf[u++]=a;buf[u++]=b;for(let i=0;i<41;i++)buf[u++]=f[i];if(u===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));u=0}}}
 offset+=info.positions;meta.push(info)
}
if(u)fs.writeSync(fd,Buffer.from(buf.buffer,0,u*4));fs.closeSync(fd);if(offset*43*4!==fs.statSync('candidates-private.u32').size)throw Error('size');
fs.writeFileSync('candidate-metadata-private.json',JSON.stringify(meta));console.log({rows:meta.length,positions:offset})
