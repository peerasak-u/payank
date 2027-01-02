import fs from 'node:fs';import {initialSpans} from '../T358-dotted-initial-shape/shape.mjs';import {orderedMarkers} from './shape.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
const out=[];
for(let k=0;k<3;k++){
 let excluded=0,excludedExact=0,kept=0,keptExact=0;
 for(let i=0;i<rows.length;i++){
  if(fold[i]===k)continue;const r=rows[i];
  if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
  let at=0,spans=new Set();for(const t of r.tokens){spans.add(at+':'+(at+t.length));at+=t.length}
  for(const [a,b] of initialSpans(r.text)){
    if(orderedMarkers(r.text.slice(a,b))){excluded++;excludedExact+=spans.has(a+':'+b)}
    else{kept++;keptExact+=spans.has(a+':'+b)}
  }
 }
 const excludedNonSingle=excluded-excludedExact;
 out.push({fold:k,excluded,excludedExact,excludedNonSingle,excludedNonSingleShare:excluded?excludedNonSingle/excluded:null,kept,keptExact,keptAgreement:kept?keptExact/kept:null,pass:excluded>=5&&excludedNonSingle>=2&&excludedNonSingle/excluded>=.2&&keptExact/kept>=.95});
}
fs.writeFileSync('train-support-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
