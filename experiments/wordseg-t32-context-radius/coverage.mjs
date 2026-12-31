import fs from 'node:fs';
import readline from 'node:readline';
import {tokenize} from '../arena-t25-nodict-contrast/package/node-loader.mjs';
import {legal,runs} from '../arena-t25-nodict-contrast/package/base/features.mjs';
const radii=[2,3,5,8,12,16];
const held=fs.readFileSync(new URL('../t18-repair-data/dev.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse).filter(r=>parseInt(r.textSha256.slice(0,2),16)&1);
const windows=(t,i,r)=>t.slice(Math.max(0,i-r),i)+'\0'+t.slice(i,i+r);
const outputs=[],wanted=Object.fromEntries(radii.map(r=>[r,new Map()]));
function cuts(ts){const c=new Set([0]);let i=0;for(const w of ts){i+=w.length;c.add(i)}return c}
for(const row of held){const p=cuts(tokenize(row.text)),g=cuts(row.tokens);for(const run of runs(row.text)){if(!run.thai)continue;for(let i=1;i<run.text.length;i++){if(!legal(run.text,i))continue;let a=run.start+i;const x={y:+g.has(a),pred:+p.has(a),key:{}};for(const r of radii){const k=windows(run.text,i,r);wanted[r].set(k,0);x.key[r]=k}outputs.push(x)}}}
let scanned=0;
// Coverage only: scan the already-approved pinned hard and pseudo text, not official.
for(const f of ['../quality-t23-refine/train.jsonl','../arena-distill/t21-pseudo-combined/pseudo-texts.jsonl']){
 for await(const line of readline.createInterface({input:fs.createReadStream(new URL(f,import.meta.url)),crlfDelay:Infinity})){
  if(!line.trim())continue;const row=JSON.parse(line);scanned++;for(const run of runs(row.text)){if(!run.thai)continue;for(let i=1;i<run.text.length;i++){if(!legal(run.text,i))continue;for(const r of radii){const k=windows(run.text,i,r);if(wanted[r].has(k))wanted[r].set(k,1)}}}
 }
}
const summary={heldRows:held.length,legalThaiPositions:outputs.length,trainTextsScanned:scanned,radii:[],scope:'Independent held only; exact window coverage against pinned hard+pseudo corpus (superset of actual exposure). No fit/selection or benchmark access; descriptive, not causal or runtime dictionary.'};
for(const r of radii){let b=[{n:0,correct:0,cut:0,join:0,extra:0,missing:0},{n:0,correct:0,cut:0,join:0,extra:0,missing:0}];for(const x of outputs){const c=b[wanted[r].get(x.key[r])];c.n++;c.correct+=+(x.pred===x.y);c.cut+=x.y;c.join+=1-x.y;c.extra+=+(x.pred>x.y);c.missing+=+(x.pred<x.y)}const rate=x=>({...x,accuracy:x.correct/x.n,cutRecall:1-x.missing/x.cut,joinRecall:1-x.extra/x.join});summary.radii.push({charactersPerSide:r,seen:rate(b[1]),unseen:rate(b[0])})}
fs.writeFileSync(new URL('./coverage-aggregate.json',import.meta.url),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
