import fs from 'node:fs';
import {segment} from '../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
import {feats} from './span-features.mjs';
const rows=fs.readFileSync(new URL('../quality-t23-refine/train.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const part=JSON.parse(fs.readFileSync(new URL('../arena-t28-native-indic/partition-private.json',import.meta.url)));
const target=new Set(part.groups.map(g=>g.target));
const TH=/^[ก-ฮะ-ฺเ-๎]+$/u;
const out=fs.createWriteStream(process.argv[2]);let stats={};
function emit(g,ri,r){
 const sy=segment(r.text,{lexicon:false,context:false}),offsets=[0];for(const w of r.tokens)offsets.push(offsets.at(-1)+w.length);if(offsets.at(-1)!==r.text.length)return;
 const sa=new Map(sy.map((s,i)=>[s.start,i])),sb=new Map(sy.map((s,i)=>[s.end,i]));
 stats[g]??={rows:0,positive:0,negative:0};stats[g].rows++;
 for(let a=0;a<r.tokens.length;a++){for(let b=a+1;b<=Math.min(r.tokens.length,a+4);b++){const start=offsets[a],end=offsets[b],w=r.text.slice(start,end);
 if(end-start>20||!TH.test(w))break;if(end-start<4)continue;const i=sa.get(start),j=sb.get(end);if(i===undefined||j===undefined||j<=i||j-i>=6)continue;
 const y=+(a+1===b),x=feats(r.text,i,j,sy);
 if(!y&&((Math.imul(ri+1,2654435761)^Math.imul(start+1,668265263)^Math.imul(end+1,374761393))>>>0)%2!==0)continue;
 out.write(JSON.stringify([g,ri,y,x,+(y&&target.has(w))])+'\n');stats[g][y?'positive':'negative']++;
 }}
}
for(const g of ['train','fit','held']){
 let ids=part[g];if(g==='train')ids=ids.filter(i=>rows[i]?.qualityReviewed||/^authored-|reviewed/.test(rows[i]?.source||'')||i%8===0);
 for(const ri of ids)emit(g,ri,rows[ri]);
}
out.end();console.log(JSON.stringify(stats,null,2));
