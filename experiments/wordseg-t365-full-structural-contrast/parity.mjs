import fs from 'node:fs';import crypto from 'node:crypto';import {unpackWeights} from './unpack8.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const texts=fs.readFileSync('parity-raw-private.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l).text);if(texts.length!==JSON.parse(fs.readFileSync('prepare-aggregate.json')).rawParityRows||new Set(texts).size!==texts.length)throw Error('raw parity count');
const freeze=JSON.parse(fs.readFileSync('candidate-freeze-private.json')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
for(const [f,h]of Object.entries(freeze.fileHashes))if(sha(f)!==h)throw Error('freeze identity');
for(const seed of [6101,7103])for(const ext of ['.bin','.json']){const f='full-s'+seed+'-ep0'+ext;if(!fs.readFileSync(f).equals(fs.readFileSync('../T345-rounded-full-soup/'+f)))throw Error('initial checkpoint mismatch')}
const dir='package/',cfg=JSON.parse(fs.readFileSync(dir+'result.json')),raw=fs.readFileSync('rounded-full-weights-private.bin'),direct=new Int8Array(raw.buffer,raw.byteOffset,raw.length),weights=unpackWeights(fs.readFileSync(dir+'weights.rans'));
const parents=[6101,7103].map(s=>{const f='full-s'+s+'-ep4',b=fs.readFileSync(f+'.bin'),levels=new Int8Array(b.buffer,b.byteOffset,8),config=JSON.parse(fs.readFileSync(f+'.json'));return {w:Int8Array.from(b.subarray(8),x=>levels[x]),levels,config};});
if(direct.length!==(1<<20)||weights.length!==direct.length||!weights.every((v,i)=>direct[i]===v))throw Error('packed weight mismatch');
const [a,b]=parents;if(a.config.scale!==b.config.scale||cfg.scale!==a.config.scale||cfg.bias!==(a.config.bias+b.config.bias)/2||cfg.threshold!==-.3)throw Error('soup config');
const lookup=new Map();for(const x of a.levels)for(const y of b.levels){const sum=x+y;lookup.set(sum,[...a.levels].sort((j,k)=>Math.abs(sum-2*j)-Math.abs(sum-2*k)||Math.abs(j)-Math.abs(k)||j-k)[0]);}
for(let i=0;i<direct.length;i++)if(direct[i]!==lookup.get(a.w[i]+b.w[i]))throw Error('fixed soup weight parity');
const packed=await import('./package/runtime.mjs'),plain=await import('./plain/runtime.mjs'),m=plain.createModel(cfg,direct),d=packed.createModel(cfg,weights);let rows=0,scoreChecks=0,fullLogits=0;
for(const text of texts){
 const p=packed.tokenize(text),q=m.tokenize(text),z=d.tokenize(text);if(p.join('')!==text||JSON.stringify(p)!==JSON.stringify(q)||JSON.stringify(p)!==JSON.stringify(z))throw Error('token parity');rows++;
 for(const r of runs(text)){
  if(!r.thai)continue;const a=m.boundary(r.text),b=d.boundary(r.text);if(a.length!==b.length||a.some((x,i)=>!Object.is(x,b[i])))throw Error('full score parity');fullLogits+=a.length;
  for(const {t,f}of features(r.text)){let sum=0;for(let j=0;j<31;j++)sum+=direct[f[j]];const expected=Math.fround(sum*cfg.scale+cfg.bias);if(!Object.is(a[t],expected))throw Error('feature-score parity');scoreChecks++;}
 }
}
const out={scope:'Frozen raw-token/weight/Float32 export parity only on all original and accepted training raw rows; no gold scoring or independent source data.',weightCount:weights.length,parentRoundedWeightParity:true,rows,scoreChecks,fullLogits,tokenMismatches:0,scoreMismatches:0,freezeIdentityVerified:true};fs.writeFileSync('parity-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
