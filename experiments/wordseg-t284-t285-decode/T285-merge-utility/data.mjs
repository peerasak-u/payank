import fs from 'node:fs';
import {geometry} from './merge.mjs';
import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const {runs}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs');
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
const gg=new Map();for(let i=0;i<rows.length;i++){if(gg.has(roots[i])&&gg.get(roots[i])!==fold[i])throw Error('leak');gg.set(roots[i],fold[i])}
function model(k){const f='inner'+k+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))}
const ms=[0,1,2].map(model),sinks=[0,1,2].map(k=>fs.openSync('outer'+k+'-features-private.jsonl','w')),counts=[0,1,2].map(k=>({outer:k,n:0,good:0,deltaTPZero:0,negative:0}));
for(let i=0;i<rows.length;i++){
 const r=rows[i],score=fold[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length||/[.ฯ]/u.test(r.text))continue;
 let at=0,G=new Set();for(const t of r.tokens){if(t.trim())G.add(at+':'+(at+t.length));at+=t.length}
 for(let outer=0;outer<3;outer++){
   if(outer===score)continue;const fit=3-outer-score;if(fit===score||fit===outer)throw Error('leak');
   for(const run of runs(r.text)){if(!run.thai)continue;const z=ms[fit].boundary(run.text),pred=[0];for(let j=1;j<z.length;j++)if(z[j]>-.3)pred.push(j);pred.push(run.text.length);
     const gold=(a,b)=>+G.has((a+run.start)+':'+(b+run.start));
     for(let j=1;j<pred.length-1;j++){const a=pred[j-1],b=pred[j],c=pred[j+1];if(c-a<7)continue;
       const delta=gold(a,c)-gold(a,b)-gold(b,c),q=counts[outer];q.n++;q.good+=delta>0;q.deltaTPZero+=delta===0;q.negative+=delta<0;
       fs.writeSync(sinks[outer],JSON.stringify([geometry(run.text,z,a,b,c,-.3),2*delta+.9])+'\n');
     }
   }
 }
}
for(const fd of sinks)fs.closeSync(fd);
fs.writeFileSync('training-aggregate.json',JSON.stringify({scope:'Cross-fit train-only candidate utility, distinct outer/fit/score group folds',counts},null,2)+'\n');console.log(counts);
