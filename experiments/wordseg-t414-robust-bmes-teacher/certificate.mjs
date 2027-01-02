import fs from 'node:fs';
import {load,boundary} from './teacher.mjs';
import {createModel as decoder} from '../T407-verified-only-factor-design/teacher-decoder/runtime.mjs';
import {createModel as native} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
if(!JSON.parse(fs.readFileSync('train-aggregate.json')).noOpPass)throw Error('no-op gate');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),data=JSON.parse(fs.readFileSync('cert-split-private.json'));
const dsrc=fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/runtime.mjs','utf8'),nsrc=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8');if(dsrc!==nsrc.replace('let n=j(e,t);return{boundary:n.boundary','let n={boundary:t};return{boundary:n.boundary'))throw Error('decoder difference');
const abbr1=fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/abbr-model.br'),abbr2=fs.readFileSync('../T342-seed-soup/runtime-rounded/abbr-model.br');if(!abbr1.equals(abbr2))throw Error('abbr difference');
const arms=['ordinary-independent','ordinary-joint','robust-independent','robust-joint'],thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const models=[0,1,2].map(j=>arms.map(a=>{const m=load(a+'-s'+j+'-ep2');return decoder({threshold:0},t=>boundary(m,t))}));
const zero=native({scale:.01432486979788792,bias:0,threshold:0},new Int8Array(1<<20)),zeroOverride=decoder({threshold:0},zero.boundary);
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const src=data.map(x=>({raw:x.fit.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache:new Map(),roots:new Set(x.fit.map(i=>roots[i]))}));
function novel(j,t){t=t.normalize('NFC');const c=src[j];if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
const pools=[],groups=new Map();let decoderChecks=0,tokenChecks=0;
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),held=rest.flatMap(j=>data[j].cert).filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 for(const j of rest){const totals=arms.map(()=>Array(9).fill(0));
  for(const i of held){
   if(fold[i]===k||src[j].roots.has(roots[i]))throw Error('cert leakage');
   const r=rows[i],g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens),oo=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(j,t));
   if(JSON.stringify(zero.tokenize(r.text))!==JSON.stringify(zeroOverride.tokenize(r.text)))throw Error('decoder zero parity');decoderChecks++;
   const rr=groups.get(roots[i])||arms.map(()=>Array(9).fill(0));groups.set(roots[i],rr);
   for(let a=0;a<arms.length;a++){const p=models[j][a].tokenize(r.text);if(p.join('')!==r.text)throw Error('reconstruction');tokenChecks++;
    const ps=new Set(spans(p).map(x=>x[0])),pc=cuts(p),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,oo.filter(([x])=>ps.has(x)).length,oo.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
    for(let n=0;n<c.length;n++){totals[a][n]+=c[n];rr[a][n]+=c[n]}
   }
  }
  pools.push({outer:k,source:j,strictRows:held.length,counts:totals});
 }
}
fs.writeFileSync('certificate-counts-private.json',JSON.stringify({pools,groups:[...groups.values()],decoderChecks,tokenChecks}));
console.log(JSON.stringify({pools:pools.length,decoderChecks,tokenChecks,roots:groups.size}));
