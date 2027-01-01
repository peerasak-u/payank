import fs from 'node:fs';
import crypto from 'node:crypto';
const R=process.env.PAYANK_WORKDIR||process.cwd();
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const {features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const rows=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const input=rows('../payank-t98-diverse-raw/quality-strict-train-private.jsonl');
const ids=new Set();const f=fs.openSync('candidate-features-private.u32','w');
const cut=t=>{let p=0;const a=new Set();for(const s of t){p+=s.length;a.add(p)}return a};
for(const r of input){
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text||ids.has(r.rowIndex)||crypto.createHash('sha256').update(r.text).digest('hex')!==r.textSha256)throw Error('invalid own consensus raw');
 ids.add(r.rowIndex);
 const cuts=cut(r.tokens),mask=new Set(r.maskPositions);
 for(const q of runs(r.text)){if(!q.thai)continue;for(const {t,f:z} of features(q.text)){
  const pos=q.start+t;
  // retain mask flag here to verify exact legal feature/position grid before exclusion.
  const v=Uint32Array.from([r.rowIndex,pos,+cuts.has(pos),+mask.has(pos),...z.slice(0,41)]);fs.writeSync(f,Buffer.from(v.buffer))
 }}
}
fs.closeSync(f);
