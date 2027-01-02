import fs from 'node:fs';import {unpackWeights} from './unpack8.mjs';
import {protectInitials} from '../T358-dotted-initial-shape/shape.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const D='../T345-rounded-full-soup/',texts=fs.readFileSync(D+'parity-raw-private.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l).text);if(texts.length!==11706||new Set(texts).size!==texts.length)throw Error('raw parity count');
const raw=fs.readFileSync(D+'rounded-full-weights-private.bin'),direct=new Int8Array(raw.buffer,raw.byteOffset,raw.length),w=unpackWeights(fs.readFileSync('package/weights.rans')),cfg=JSON.parse(fs.readFileSync('package/result.json'));
if(w.length!==1<<20||!w.every((v,i)=>v===direct[i]))throw Error('weight parity');
const base=await import(D+'package/runtime.mjs'),packed=await import('./package/runtime.mjs'),plain=await import('./plain/runtime.mjs'),a=base.createModel(cfg,w),b=packed.createModel(cfg,w),c=plain.createModel(cfg,direct),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
let rows=0,changed=0,removedCuts=0,scoreChecks=0,fullLogits=0;
for(const text of texts){
 const original=base.tokenize(text),expected=protectInitials(text,original),p=packed.tokenize(text),q=b.tokenize(text),z=c.tokenize(text);
 if(p.join('')!==text||JSON.stringify(p)!==JSON.stringify(q)||JSON.stringify(p)!==JSON.stringify(z)||JSON.stringify(p)!==JSON.stringify(expected))throw Error('token parity');
 changed+=JSON.stringify(p)!==JSON.stringify(original);removedCuts+=original.length-p.length;rows++;
 const legal=new Set([...seg.segment(text)].map(x=>x.index)),cuts=new Set([0]);let at=0;for(const t of original){at+=t.length;cuts.add(at)}
 at=0;for(const t of p){if(!cuts.has(at)||at&&(!legal.has(at)||/[เแโใไ]$/u.test(text.slice(0,at))||/^[ัิีึืฺุู็่้๊๋์ํ๎]/u.test(text.slice(at))))throw Error('illegal/new cut');if(/\s/u.test(t)&&!/^[\s]+$/u.test(t))throw Error('mixed whitespace');at+=t.length}
 for(const r of runs(text)){if(!r.thai)continue;const x=a.boundary(r.text),y=b.boundary(r.text),z=c.boundary(r.text);if(x.length!==y.length||x.length!==z.length||x.some((v,i)=>!Object.is(v,y[i])||!Object.is(v,z[i])))throw Error('full logits parity');fullLogits+=x.length;
 for(const {t,f}of features(r.text)){let sum=0;for(let j=0;j<31;j++)sum+=w[f[j]];if(!Object.is(x[t],Math.fround(sum*cfg.scale+cfg.bias)))throw Error('feature score');scoreChecks++}
 }
}
let out={scope:'Frozen own original + accepted train raw surface only, no gold scoring; exact base plus unchanged T358 rule wrapper parity',weightCount:w.length,rows,changed,removedCuts,scoreChecks,fullLogits,tokenMismatches:0,scoreMismatches:0,newCuts:0,graphemeWhitespaceRoundtrip:true};fs.writeFileSync('parity-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
