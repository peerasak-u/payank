import fs from 'node:fs';import crypto from 'node:crypto';import readline from 'node:readline';
const R=process.env.PAYANK_WORKDIR||'./payank-workdir';
const{runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const source='../payank-t155-guideline-data/train-new-private.jsonl',fd=fs.openSync('trusted-features-private.u32','w'),buf=new Uint32Array(4096*43);let u=0;
function stats(){return{rows:0,legal:0,shortMasked:0,longMasked:0,eitherMasked:0,positions:0,Spositive:0,Lpositive:0,disagree:0}}
const total=stats(),bySource={};
const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};
for await(const line of readline.createInterface({input:fs.createReadStream(source),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('nontrain');
 if(r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('roundtrip');
 const egc=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(r.text)].map(x=>x.index));const s=cuts(r.tokens),l=cuts(r.longTokens),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 const key=r.contextSource||r.priorSource||r.source||'unknown';const a0=bySource[key]??=stats();for(const v of [total,a0])v.rows++;
 for(const x of l)if(!s.has(x))throw Error('non-nested');
 for(const q of runs(r.text)){if(!q.thai)continue;for(const{t,f}of features(q.text)){
  const at=q.start+t;if(!egc.has(at))continue;for(const v of [total,a0]){v.legal++;v.shortMasked+=sm.has(at);v.longMasked+=lm.has(at);v.eitherMasked+=sm.has(at)||lm.has(at)}
  if(sm.has(at)||lm.has(at))continue;
  const a=+s.has(at),b=+l.has(at);if(b>a)throw Error('non-nested trusted');
  for(const v of [total,a0]){v.positions++;v.Spositive+=a;v.Lpositive+=b;v.disagree+=a!==b}
  buf[u++]=a;buf[u++]=b;for(let i=0;i<41;i++)buf[u++]=f[i];if(u===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));u=0}
 }}
}
if(u)fs.writeSync(fd,Buffer.from(buf.buffer,0,u*4));fs.closeSync(fd);
if(total.positions*43*4!==fs.statSync('trusted-features-private.u32').size)throw Error('size');
const fileSha=crypto.createHash('sha256');for await(const b of fs.createReadStream('trusted-features-private.u32'))fileSha.update(b);
const result={scope:'T155 guideline data train only; legal positions with both criteria trusted, identical feature bytes across all arms; exclude either mask.',...total,bySource,featureSha256:fileSha.digest('hex')};fs.writeFileSync('feature-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(total);
