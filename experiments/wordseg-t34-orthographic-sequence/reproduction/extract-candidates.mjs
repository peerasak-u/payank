import fs from'node:fs';import{orthography,featureNames}from'../arena-t33-spelling-class/orthography.mjs';import{sequences}from'./sequence.mjs';
const rows=fs.readFileSync(new URL('../quality-t23-refine/train.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const part=JSON.parse(fs.readFileSync(new URL('../arena-t26-lexical-dropout/partition-private.json',import.meta.url)));
const target=new Set(part.groups.map(g=>g.target)),TH=/^[ก-ฮะ-ฺเ-๎]+$/u;
const path=process.argv[2],out=fs.createWriteStream(path+'/examples-private.jsonl'),spanout=fs.createWriteStream(path+'/abstract-spans-private.jsonl'),cache=new Map;let stats={};
function v(w){let z=cache.get(w);if(!z){const f=orthography(w),x=featureNames.map(k=>f[k]),seq=sequences(w);z={id:cache.size,x};cache.set(w,z);spanout.write(JSON.stringify([z.id,x,seq])+'\n')}return z}
function extract(g,ri,r){const ts=r.tokens;if(!ts||ts.join('')!==r.text)return;let off=0,offsets=[0];for(const t of ts){off+=t.length;offsets.push(off)}
 stats[g]??={rows:0,positive:0,negative:0,focal:0};stats[g].rows++;
 for(let a=0;a<ts.length;a++)for(let b=a+1;b<=Math.min(a+4,ts.length);b++){
  const start=offsets[a],end=offsets[b],w=r.text.slice(start,end);if(!TH.test(w)||w.length>20)break;if(w.length<2)continue;const y=+(b===a+1);
  if(!y&&((Math.imul(ri+1,2654435761)^Math.imul(start+1,668265263)^Math.imul(end+1,374761393))>>>0)%3!==0)continue;
  const z=v(w);if(z.x[1]>6)continue;const focal=+(y&&target.has(w));stats[g].focal+=focal;stats[g][y?'positive':'negative']++;out.write(JSON.stringify([g,ri,y,z.id,focal])+'\n')
 }
}
for(const g of ['train','fit','held']){let ids=part[g];if(g==='train')ids=ids.filter(i=>rows[i]?.qualityReviewed||/^authored-|reviewed/.test(rows[i]?.source||''));for(const i of ids)extract(g,i,rows[i])}
out.end();spanout.end();fs.writeFileSync('span-extract-aggregate.json',JSON.stringify({stats,uniqueAbstractSpans:cache.size,scope:'Same T33 sample, T26 family holdout, reviewed original hard rows only; isolated spelling no context.'},null,2));console.log(JSON.stringify(stats));
