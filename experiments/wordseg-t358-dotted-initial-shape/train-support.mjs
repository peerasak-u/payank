import fs from 'node:fs';import {initialSpans} from './shape.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
const out=[];
for(let k=0;k<3;k++){
 let n=0,exact=0;
 for(let i=0;i<rows.length;i++){
  if(fold[i]===k)continue;const r=rows[i];
  if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
  let at=0,spans=new Set();for(const t of r.tokens){spans.add(at+':'+(at+t.length));at+=t.length}
  for(const [a,b] of initialSpans(r.text)){n++;exact+=spans.has(a+':'+b)}
 }
 out.push({fold:k,matched:n,exact,agreement:n?exact/n:null,pass:n>=10&&exact/n>=.95});
}
fs.writeFileSync('train-support-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
