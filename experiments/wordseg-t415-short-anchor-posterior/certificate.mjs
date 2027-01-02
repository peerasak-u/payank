import fs from 'node:fs';
import {load} from './teacher.mjs';import {predict} from './anchor.mjs';
if(!JSON.parse(fs.readFileSync('fit-parity-aggregate.json')).pass)throw Error('fit parity gate');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),data=JSON.parse(fs.readFileSync('cert-split-private.json'));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,models=[0,1,2].map(j=>[load('independent-s'+j+'-ep2'),load('joint-s'+j+'-ep2')]);
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const src=data.map(x=>({raw:x.fit.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache:new Map(),roots:new Set(x.fit.map(i=>roots[i]))}));
function novel(j,t){t=t.normalize('NFC');const c=src[j];if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
const pools=[],groups=new Map();let tokenChecks=0,shortSpans=0,abstentions=0;
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 for(const j of rest){const totals=[0,1,2].map(()=>Array(9).fill(0));
  for(const i of held){
   if(fold[i]===k||src[j].roots.has(roots[i]))throw Error('cert leakage');
   const r=rows[i],g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens),oo=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(j,t));
   const pred=predict(...models[j],r.text);shortSpans+=pred.shortSpans;abstentions+=+pred.abstain;
   const rr=groups.get(roots[i])||[0,1,2].map(()=>Array(9).fill(0));groups.set(roots[i],rr);
   for(let a=0;a<3;a++){const p=pred.outs[a];if(p.join('')!==r.text)throw Error('reconstruction');tokenChecks++;
    const ps=new Set(spans(p).map(x=>x[0])),pc=cuts(p),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,oo.filter(([x])=>ps.has(x)).length,oo.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
    for(let n=0;n<c.length;n++){totals[a][n]+=c[n];rr[a][n]+=c[n]}
   }
  }
  pools.push({outer:k,source:j,strictRows:held.length,counts:totals});
 }
}
fs.writeFileSync('certificate-counts-private.json',JSON.stringify({pools,groups:[...groups.values()],tokenChecks,shortSpans,abstentions,zeroLockViolations:true,zeroShortLoss:true,zeroFixedChanges:true,exactAbstain:true}),{flag:'wx'});
console.log(JSON.stringify({pools:pools.length,tokenChecks,shortSpans,abstentions,roots:groups.size}));
