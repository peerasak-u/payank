import fs from 'node:fs';
import {load} from './teacher.mjs';import {predict} from './router.mjs';
if(fs.existsSync('certificate-counts-private.json'))throw Error('certificate already scored');if(!JSON.parse(fs.readFileSync('actual-additivity-aggregate.json')).pass||!JSON.parse(fs.readFileSync('fit-parity-aggregate.json')).pass)throw Error('fit parity gate');
const P='../rebuild/',lines=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n'),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),data=JSON.parse(fs.readFileSync('cert-split-private.json'));
const allowed=new Set(data.flatMap(x=>[...x.fit,...x.cert])),rows=new Map([...allowed].map(i=>[i,JSON.parse(lines[i])]));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,models=[0,1,2].map(j=>[load('independent-s'+j+'-ep2'),load('joint-s'+j+'-ep2'),JSON.parse(fs.readFileSync('meta-s'+j+'-coef-private.json'))]);
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const src=data.map(x=>({raw:x.fit.map(i=>rows.get(i).text.normalize('NFC')).join('\0'),cache:new Map(),roots:new Set(x.fit.map(i=>roots[i]))}));
function novel(j,t){t=t.normalize('NFC');const c=src[j];if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
const pools=[],groups=new Map();let tokenChecks=0,blocks=0,selected=0,abstentions=0;
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows.get(i).maskPositions||[]),...(rows.get(i).shortMaskPositions||[]),...(rows.get(i).longMaskPositions||[])].length);
 for(const j of rest){const totals=[0,1,2,3].map(()=>Array(9).fill(0));
  for(const i of held){
   if(fold[i]===k||src[j].roots.has(roots[i]))throw Error('cert leakage');
   const r=rows.get(i),g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens),oo=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(j,t));
   const pred=predict(models[j][0],models[j][1],r.text,models[j][2]);for(const t of pred.traces){blocks+=t.blocks.length;selected+=t.selected.size;}abstentions+=+pred.abstain;
   const rr=groups.get(roots[i])||[0,1,2,3].map(()=>Array(9).fill(0));groups.set(roots[i],rr);
   for(let a=0;a<4;a++){const p=pred.outs[a];if(p.join('')!==r.text)throw Error('reconstruction');tokenChecks++;
    const ps=new Set(spans(p).map(x=>x[0])),pc=cuts(p),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,oo.filter(([x])=>ps.has(x)).length,oo.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
    for(let n=0;n<c.length;n++){totals[a][n]+=c[n];rr[a][n]+=c[n]}
   }
  }
  pools.push({outer:k,source:j,strictRows:held.length,counts:totals});
 }
}
fs.writeFileSync('certificate-counts-private.json',JSON.stringify({pools,groups:[...groups.values()],tokenChecks,blocks,selected,abstentions,wholeBlockParity:true,zeroFixedChanges:true,exactAbstain:true}),{flag:'wx'});
console.log(JSON.stringify({pools:pools.length,tokenChecks,blocks,selected,abstentions,roots:groups.size}));
