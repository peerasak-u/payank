import fs from 'node:fs';import crypto from 'node:crypto';
import {tokenize as criterion} from './full-package/node-loader.mjs';
import {tokenize as control} from './full-control-package/node-loader.mjs';
const train='../../quality-t23-refine/train.jsonl',dev='../../t18-repair-data/dev.jsonl';
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),read=p=>{const raw=fs.readFileSync(p);return raw.toString().trim().split('\n').map(JSON.parse)};
if(sha(fs.readFileSync(train))!=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'||sha(fs.readFileSync(dev))!=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0')throw Error('data pin');
const pseudo='../../arena-distill/t21-pseudo-combined/pseudo-texts.jsonl';if(sha(fs.readFileSync(pseudo))!=='34127d482766d9779faaaf67c287a31f5d3e8f4807dcc19cbe8e59e49007d123')throw Error('pseudo pin');const rows=read(train),extra=read(pseudo),known=new Set(rows.flatMap(r=>r.tokens)),raw=[...rows,...extra].map(r=>r.text).join('\u0000');
const held=read(dev).filter(r=>parseInt(sha(r.text).slice(0,2),16)%2===1);
const kindCache=new Map(),Thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function kind(t){if(!kindCache.has(t))kindCache.set(t,known.has(t)?'seenAsGold':raw.includes(t)?'substringOnly':'absent');return kindCache.get(t)}
const lookup=t=>{let o=0;return new Set(t.map(w=>{const a=o;o+=w.length;return a+':'+o}))};
const out={};
for(const [arm,fn] of Object.entries({control,criterion})){
 const buckets={};for(const r of held){
  const pred=fn(r.text);if(pred.join('')!==r.text)throw Error('roundtrip');
  const spans=lookup(pred);let o=0;
  for(const t of r.tokens){const a=o;o+=t.length;if(t.length<3||!Thai.test(t))continue;const k=kind(t);for(const len of ['>=3',...(t.length>=6?['>=6']:[])]){
    const slot=buckets[len]??={};const b=slot[k]??={n:0,exact:0,distinct:new Set()};b.n++;b.exact+=Number(spans.has(a+':'+o));b.distinct.add(t)
  }}
 }
 for(const v of Object.values(buckets))for(const b of Object.values(v)){b.distinct=b.distinct.size;b.recall=b.exact/b.n}
 out[arm]=buckets;
}
fs.writeFileSync('full-held-lexical-coverage-aggregate.json',JSON.stringify({heldRows:held.length,trainRows:rows.length,pseudoRows:extra.length,definition:'Gold Thai spans by exact text exposure in pinned hard+pseudo training (known gold hard only); approximate exposure rather than family-held. Length UTF16, small absent subset.',arms:out},null,2));console.log(JSON.stringify(out,null,2))
