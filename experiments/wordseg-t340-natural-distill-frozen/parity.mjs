import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const texts=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l).text),out={scope:'Exact raw-token/weight/Float32 parity only, no gold scores',arms:{}};texts.push(...fs.readFileSync('../T330-natural-manual-short/accepted-private.jsonl','utf8').trimEnd().split('\n').map(l=>JSON.parse(l).text));
for(const name of ['b20-6101-ep4']){
 const dir='packages/'+name+'/',cfg=JSON.parse(fs.readFileSync(dir+'result.json')),raw=fs.readFileSync(name+'.bin'),weights=unpackWeights(fs.readFileSync(dir+'weights.rans')),levels=new Int8Array(raw.buffer,raw.byteOffset,8);
 const direct=Int8Array.from(raw.subarray(8),x=>levels[x]);if(weights.length!==1<<20||direct.some((v,i)=>v!==weights[i]))throw Error('weight mismatch');
 const packed=await import('./'+dir+'runtime.mjs'),plain=await import('./plain/'+name+'/runtime.mjs');const m=plain.createModel(cfg,direct),d=packed.createModel(cfg,weights);
 let rows=0,scoreChecks=0,fullLogits=0;
 for(const text of texts){
  const p=packed.tokenize(text),q=m.tokenize(text),z=d.tokenize(text);if(p.join('')!==text||JSON.stringify(p)!==JSON.stringify(q)||JSON.stringify(p)!==JSON.stringify(z))throw Error('token parity');rows++;
  for(const r of runs(text)){if(!r.thai)continue;const a=m.boundary(r.text),b=d.boundary(r.text);if(a.length!==b.length||a.some((x,i)=>!Object.is(x,b[i])))throw Error('full score parity');fullLogits+=a.length;
   for(const {t,f}of features(r.text)){let sum=0;for(let j=0;j<31;j++)sum+=direct[f[j]];const expected=Math.fround(sum*cfg.scale+cfg.bias);if(!Object.is(a[t],expected))throw Error('feature-score parity');scoreChecks++;}
  }
 }
 out.arms[name]={weightCount:weights.length,rows,scoreChecks,fullLogits,tokenMismatches:0,scoreMismatches:0};console.log(name,out.arms[name])
}
fs.writeFileSync('parity-aggregate.json',JSON.stringify(out,null,2)+'\n');
