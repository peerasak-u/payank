// Sweep only development data; do not select parameters using the held-out files.
import fs from "node:fs";
import { tokenize } from "../dist/index.js";
const load = name => JSON.parse(fs.readFileSync(new URL(name,import.meta.url)));
const base = load("./fixtures.json").map(f=>({
 text:f.syllables.replaceAll("|",""),
 golds:[f.syllables,...(f.alternatives??[])].map(x=>x.split("|"))
}));
const chat = load("./tuning-chat.json").map(r=>({text:r.text,golds:[r.syllables]}));
function cuts(tokens){let i=0;return new Set(tokens.slice(0,-1).map(x=>i+=x.length));}
function evaluate(rows,spanPenalty){
 let exact=0,tp=0,fp=0,fn=0;
 for(const row of rows){
  const pred=cuts(tokenize(row.text,{spanPenalty}));
  const best=row.golds.map(tokens=>{
   const gold=cuts(tokens),t=[...pred].filter(x=>gold.has(x)).length;
   return {tp:t,fp:pred.size-t,fn:gold.size-t};
  }).sort((a,b)=>a.fp+a.fn-b.fp-b.fn)[0];
  tp+=best.tp;fp+=best.fp;fn+=best.fn;if(best.fp+best.fn===0)exact++;
 }
 return {exact,n:rows.length,f1:Number((100*2*tp/(2*tp+fp+fn)).toFixed(2)),fp,fn};
}
for(let spanPenalty=2;spanPenalty<=10;spanPenalty+=0.5){
 console.log(JSON.stringify({spanPenalty,originalDev:evaluate(base,spanPenalty),chatDev:evaluate(chat,spanPenalty)}));
}
