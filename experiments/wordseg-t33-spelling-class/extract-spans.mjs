import fs from 'node:fs';
import {orthography,featureNames} from './orthography.mjs';
const rows=fs.readFileSync(new URL('../quality-t23-refine/train.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const part=JSON.parse(fs.readFileSync(new URL('../arena-t26-lexical-dropout/partition-private.json',import.meta.url)));
const target=new Set(part.groups.map(g=>g.target)),TH=/^[ก-ฮะ-ฺเ-๎]+$/u;
const out=fs.createWriteStream(process.argv[2]),cache=new Map;
let stats={};
function v(w){let x=cache.get(w);if(!x){const f=orthography(w);x=featureNames.map(k=>f[k]);cache.set(w,x)}return x}
function extract(g,ri,r){
 const ts=r.tokens;if(!ts||ts.join('')!==r.text)return;
 let off=0;const offsets=[0];for(const t of ts){off+=t.length;offsets.push(off)}
 stats[g]??={rows:0,positive:0,negative:0,focal:0};stats[g].rows++;
 for(let a=0;a<ts.length;a++)for(let b=a+1;b<=Math.min(a+4,ts.length);b++){
  let start=offsets[a],end=offsets[b],w=r.text.slice(start,end);
  if(!TH.test(w)||w.length>20)break;if(w.length<2)continue;
  const y=+(b===a+1);
  // Deterministic matched negative sample; all positives.
  if(!y&&((Math.imul(ri+1,2654435761)^Math.imul(start+1,668265263)^Math.imul(end+1,374761393))>>>0)%3!==0)continue;
  const x=v(w);if(x[1]>6)continue;
  const focal=+(y&&target.has(w));stats[g].focal+=focal;stats[g][y?'positive':'negative']++;out.write(JSON.stringify([g,ri,y,x,focal])+'\n');
 }
}
for(const g of ['train','fit','held']){
 let ids=part[g];
 if(g==='train')ids=ids.filter(i=>rows[i]?.qualityReviewed||/^authored-|reviewed/.test(rows[i]?.source||''));
 for(const i of ids)extract(g,i,rows[i]);
}
out.end();console.log(JSON.stringify({stats,cacheUniqueSpans:cache.size,scope:'Only pinned hard training corpus reviewed/authored train, T26 family held fit/held. Isolated word shape, no context, no raw samples in report.'},null,2));
