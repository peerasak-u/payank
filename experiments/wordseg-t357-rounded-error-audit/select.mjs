import fs from 'node:fs';import {createHash} from 'node:crypto';import {createModel} from '../T274-width-oof/runtime-20/runtime.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const models=[0,1,2].map(k=>{let dir='../T342-seed-soup/rounded-new-f'+k,raw=fs.readFileSync(dir+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(dir+'-config.json'));return createModel(cfg,new Int8Array(raw.buffer,raw.byteOffset,raw.length))});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0;return tokens.map(t=>{let a=at;at+=t.length;return {a,b:at,t}})}
function source(r){let s=r.contextSource||r.priorSource||r.source;if(['T73-coverage','T72-broad'].includes(s))return 'coverage';if(s==='wiki')return 'wiki';if(['tatoeba','talpco-weakword'].includes(s))return 'sentence_corpora';return 'authored_other'}
function lb(k,t){return t.length<=3?'1-3':t.length<=6?'4-6':thai.test(t)&&novel(k,t)?'7+ThaiOOV':'7+other'}
function clip(arr,at){return arr.filter(x=>x.b>=at-12&&x.a<=at+12).map(x=>x.t).join('|')}
const errors=[],totals={},pop={},sentences={};let strict=0;
function counter(s,l){return totals[s+'|'+l]??={goldSpans:0,exactSpans:0,spansWithFalseCuts:0,falseCuts:0,goldBoundaries:0,missedCuts:0}}
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 strict++;const s=source(r),k=fold[i];sentences[s]=(sentences[s]||0)+1;const G=spans(r.tokens),p=models[k].tokenize(r.text);
 if(p.join('')!==r.text)throw Error('roundtrip');const A=spans(p),ga=new Set(G.slice(0,-1).map(x=>x.b)),pa=new Set(A.slice(0,-1).map(x=>x.b)),ps=new Set(A.map(x=>x.a+':'+x.b));
 function add(type,at,word){const l=lb(k,word),key=s+'|'+l,hash=createHash('sha256').update('T357-position-v1:'+r.id+':'+type+':'+at).digest('hex');
  errors.push({type,s,l,key,hash,id:r.id,at,ctx:r.text.slice(Math.max(0,at-20),at)+'⟦⟧'+r.text.slice(at,at+20),gold:clip(G,at),pred:clip(A,at)});pop[type+'|'+key]=(pop[type+'|'+key]||0)+1;
 }
 for(let n=0;n<G.length;n++){const g=G[n],t=g.t;if(t.trim()){let c=counter(s,lb(k,t));c.goldSpans++;if(ps.has(g.a+':'+g.b))c.exactSpans++;let falsecuts=[...pa].filter(q=>q>g.a&&q<g.b);if(falsecuts.length)c.spansWithFalseCuts++;c.falseCuts+=falsecuts.length;for(const at of falsecuts)add('false',at,t)}
  else {const falsecuts=[...pa].filter(q=>q>g.a&&q<g.b);if(falsecuts.length)throw Error('unexpected whitespace internal split')}
  if(n+1<G.length){const right=G[n+1],word=(t.trim()&&(!right.t.trim()||t.length>=right.t.length))?t:right.t;const c=counter(s,lb(k,word));c.goldBoundaries++;if(!pa.has(g.b)){c.missedCuts++;add('miss',g.b,word)}}
 }
}
function sample(type){const strata={};for(const e of errors.filter(x=>x.type===type))(strata[e.key]??=[]).push(e);for(const x of Object.values(strata))x.sort((a,b)=>a.hash.localeCompare(b.hash));const result=[];while(result.length<50){let changed=false;for(const key of Object.keys(strata).sort()){if(strata[key].length){result.push(strata[key].shift());changed=true}if(result.length===50)break}if(!changed)throw Error('insufficient')}
 return result}
const sampleRows=[...sample('false'),...sample('miss')],sampleCounts={};for(const x of sampleRows)sampleCounts[x.type+'|'+x.key]=(sampleCounts[x.type+'|'+x.key]||0)+1;
fs.writeFileSync('sample-private.jsonl',sampleRows.map(x=>JSON.stringify(x)).join('\n')+'\n');
const packed={strictRows:strict,sourceRows:sentences,sourceLengthStats:totals,errorPopulation:pop,sampleCounts};fs.writeFileSync('selection-aggregate.json',JSON.stringify(packed,null,2)+'\n');
console.log('strict rows',strict,'errors',errors.length,'sample',sampleRows.length);
for(let [i,r]of sampleRows.entries())console.log(i,r.type,r.s,r.l,r.ctx,'\tG',r.gold,'\tP',r.pred);
