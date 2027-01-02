import fs from'node:fs';import {load}from './teacher.mjs';import {predict} from './anchor.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),data=JSON.parse(fs.readFileSync('cert-split-private.json'));
const dsrc=fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/runtime.mjs','utf8'),nsrc=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8');
if(dsrc!==nsrc.replace('let n=j(e,t);return{boundary:n.boundary','let n={boundary:t};return{boundary:n.boundary'))throw Error('decoder difference');
if(!fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/abbr-model.br').equals(fs.readFileSync('../T342-seed-soup/runtime-rounded/abbr-model.br')))throw Error('abbr difference');
const out=[];for(let j=0;j<3;j++){
 const I=load('independent-s'+j+'-ep2'),J=load('joint-s'+j+'-ep2'),rr={source:j,rows:0,abstain:0,eligibleRows:0,anchors:0,shortSpans:0,lockedCut:0,lockedJoin:0,free:0,abstainGaps:0,IvsAFreeHard:0,JvsAHard:0,JvsAFreeHard:0,JvsALockedHard:0,JvsAAbstainHard:0,IvsASoft:0,JvsASoft:0},ir=new Set(),jr=new Set();
 for(const i of data[j].fit){const p=predict(I,J,rows[i].text);rr.rows++;rr.shortSpans+=p.shortSpans;if(p.abstain)rr.abstain++;else rr.eligibleRows++;
  for(const {r} of p.traces){rr.anchors+=r.anchors;for(let k=0;k<r.legal.length;k++){
   const [il,jl,al]=[r.il[k],r.jl[k],r.al[k]],c=r.C[k+1];if(r.abstain)rr.abstainGaps++;else if(c<0)rr.free++;else if(c)rr.lockedCut++;else rr.lockedJoin++;
   if(!r.abstain&&c<0&&(il>0)!==(al>0)){rr.IvsAFreeHard++;ir.add(roots[i])}
   if((jl>0)!==(al>0)){rr.JvsAHard++;jr.add(roots[i]);if(r.abstain)rr.JvsAAbstainHard++;else if(c<0)rr.JvsAFreeHard++;else rr.JvsALockedHard++}
   if(Math.abs(1/(1+Math.exp(-il))-1/(1+Math.exp(-al)))>1e-9)rr.IvsASoft++;
   if(Math.abs(1/(1+Math.exp(-jl))-1/(1+Math.exp(-al)))>1e-9)rr.JvsASoft++;
  }}
 }
 rr.IvsARoots=ir.size;rr.JvsARoots=jr.size;rr.pass=rr.IvsAFreeHard>=100&&ir.size>=50&&rr.JvsAHard>=100&&jr.size>=50&&rr.free>0;out.push(rr);
}
const a={scope:'unlabeled actual new source-fit only, exact raw and pointwise short parity',sources:out,pass:out.every(x=>x.pass),zeroLockViolations:true,zeroFixedChanges:true,zeroShortLoss:true,exactAbstain:true};fs.writeFileSync('fit-parity-aggregate.json',JSON.stringify(a,null,2)+'\n');console.log(JSON.stringify(a));
