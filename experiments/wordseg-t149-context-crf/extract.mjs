import fs from 'node:fs';
import readline from 'node:readline';
import {context,decode,SIZE} from './crf.mjs';
import {createModel as rawModel} from '../payank-t135-corrected-qat-distill/trimmed/distill-ep2/base/runtime.mjs';
import {unpackWeights} from '../payank-t135-corrected-qat-distill/trimmed/distill-ep2/unpack.mjs';
import {runs,syllableFeatures} from '../payank-t135-corrected-qat-distill/trimmed/distill-ep2/base/syllable-features.mjs';
const p=new URL('../payank-t135-corrected-qat-distill/trimmed/distill-ep2/',import.meta.url);
const read=f=>fs.readFileSync(new URL(f,p));
const cfg=JSON.parse(read('result.json')),base=rawModel(cfg,unpackWeights(read('weights.rans')));
const out=fs.createWriteStream(new URL('train-sequences-private.bin',import.meta.url));
let rows=0,pos=0,seqs=0,zeroParity=0,masked=0,prev=0;
function flush(a){if(!a.length)return;const b=Buffer.alloc(4+a.length*8);b.writeUInt32LE(a.length);a.forEach(([v,u,k,y],i)=>{b.writeFloatLE(v,4+8*i);b[8+8*i]=u;b[9+8*i]=k;b[10+8*i]=y});out.write(b);seqs++;pos+=a.length}
for await(const line of readline.createInterface({input:fs.createReadStream(new URL('../payank-t121-active-growth/clean-train-private.jsonl',import.meta.url)),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('nontrain');
 if(r.tokens.join('')!==r.text)throw Error('roundtrip');
 const cuts=new Set;let t=0;for(const w of r.tokens){t+=w.length;cuts.add(t)}
 const mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 rows++;
 for(const q of runs(r.text)){if(!q.thai)continue;const f=syllableFeatures(q.text),z=base.boundary(q.text,f),c=context(z,cfg.threshold,f.sy),d=decode(z,cfg.threshold,f.sy,new Int8Array(SIZE));
 if(JSON.stringify(d)!==JSON.stringify(c.p.filter(i=>z[i]>cfg.threshold)))throw Error('zero parity');
 zeroParity+=c.p.length;
 let a=[];for(let i=0;i<c.p.length;i++){const at=q.start+c.p[i];if(mask.has(at)){flush(a);a=[];masked++;continue}
 a.push([z[c.p[i]]-cfg.threshold,c.u[i],c.k[i],+cuts.has(at)]);}
 flush(a)}
}
out.end();await new Promise(r=>out.on('finish',r));const stats={rows,pos,seqs,masked,zeroParity};
fs.writeFileSync(new URL('extract-aggregate.json',import.meta.url),JSON.stringify(stats,null,2)+'\n');console.log(stats)
