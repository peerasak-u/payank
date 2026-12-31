import fs from 'node:fs';
import {createHash}from'node:crypto';
import {runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p));
const rows=read('../t23-refine-data/train.jsonl'),external=read('../t18-repair-data/dev.jsonl'),P=json('../arena-t26-lexical-dropout/partition-private.json'),sel=json('fit-selection.json');
const trainWords=new Set;for(const i of P.train)for(const w of rows[i].tokens)trainWords.add(w);
const targetByRow=new Map;for(const g of P.groups)for(const i of g.goldRows){const x=targetByRow.get(i)||new Set;x.add(g.target);targetByRow.set(i,x)}
const spans=t=>{let a=0,out=new Map;for(const w of t){const b=a+w.length;if(w.trim())out.set(a+':'+b,w);a=b}return out};
function evaluate(tokenize,corpus,ids,group){
 const bySource={},cnt={matched:0,predicted:0,gold:0,n:0,exact:0},focal={matched:0,total:0},known={matched:0,total:0},unknown={matched:0,total:0};
 for(const i of ids){
  const r=corpus[i],ps=tokenize(r.text);if(ps.join('')!==r.text)throw Error('round-trip');
  const p=spans(ps),g=spans(r.tokens);let both=0;
  for(const [k,w]of g){
    const yes=p.has(k);both+=yes;
    if(!/^[ก-ฮะ-ฺเ-๎]+$/u.test(w)||w.length<3)continue;
    const a=trainWords.has(w)?known:unknown;a.total++;a.matched+=yes;
    if(group&&targetByRow.get(i)?.has(w)){focal.total++;focal.matched+=yes}
  }
  const z=bySource[r.source]??=[0,0,0];z[0]+=both;z[1]+=p.size;z[2]+=g.size;
  cnt.n++;cnt.matched+=both;cnt.predicted+=p.size;cnt.gold+=g.size;cnt.exact+=+(both===p.size&&both===g.size)
 }
 const v=Object.values(bySource),ratio=x=>x.total?x.matched/x.total:null;
 return {...cnt,micro:2*cnt.matched/(cnt.predicted+cnt.gold),macro:v.reduce((s,[a,b,c])=>s+2*a/(b+c),0)/v.length,known:{...known,recall:ratio(known)},unknown:{...unknown,recall:ratio(unknown)},focal:{...focal,recall:ratio(focal)}};
}
const synFit=read('synthetic-fit-private.jsonl'),synHeld=read('synthetic-held-private.jsonl');
function synthetic(tokenize,rows){
 const groups={};for(const r of rows){
  const ps=tokenize(r.text);if(ps.join('')!==r.text)throw Error('roundtrip');
  let k=0,c=new Set([0]);for(const w of ps){k+=w.length;c.add(k)}
  const yes=r.kind==='positive'?c.has(r.a)&&c.has(r.b)&&![...c].some(j=>r.a<j&&j<r.b):c.has(r.b);
  for(const g of [r.kind,r.type]){const m=groups[g]??={correct:0,total:0};m.total++;m.correct+=+yes}
 }
 for(const m of Object.values(groups))m.rate=m.correct/m.total;return groups;
}
const result=[];
const baseline=await import('../arena-t28-loan-royal/package-loan69/node-loader.mjs');
for(const [arm,tok]of [['T28',baseline.tokenize],['T25',(await import('../arena-t25-nodict-contrast/package/node-loader.mjs')).tokenize]]){
 const d={arm,syntheticFit:synthetic(tok,synFit),syntheticHeld:synthetic(tok,synHeld)};
 if(arm==='T28'){d.fit=evaluate(tok,rows,P.fit,true);d.held=evaluate(tok,rows,P.held,true)}
 d.independentFit=evaluate(tok,external,external.map((_,i)=>i).filter(i=>parseInt(external[i].textSha256.slice(0,2),16)%2===0),false);
 d.independentHeld=evaluate(tok,external,external.map((_,i)=>i).filter(i=>parseInt(external[i].textSha256.slice(0,2),16)%2===1),false);
 result.push(d);console.log(JSON.stringify(d));
}
for(const m of sel.arms){
 const dir='./package-'+m.arm+'/',mod=await import(dir+'runtime.mjs');
 const manifest=json('frozen-'+m.arm+'.json');let size=0;for(const [p,h]of Object.entries(manifest.files)){let b=fs.readFileSync(dir+p);size+=b.length;if(createHash('sha256').update(b).digest('hex')!==h)throw Error('hash')}
 if(size!==manifest.rawBytes||size>1440000)throw Error('size');
 const model=mod.createModel(json(dir+'result.json'),fs.readFileSync(dir+'weights.bin'));
 const item={arm:m.arm,size,fit:evaluate(model.tokenize,rows,P.fit,true),held:evaluate(model.tokenize,rows,P.held,true),independentFit:evaluate(model.tokenize,external,external.map((_,i)=>i).filter(i=>parseInt(external[i].textSha256.slice(0,2),16)%2===0),false),independentHeld:evaluate(model.tokenize,external,external.map((_,i)=>i).filter(i=>parseInt(external[i].textSha256.slice(0,2),16)%2===1),false),syntheticFit:synthetic(model.tokenize,synFit),syntheticHeld:synthetic(model.tokenize,synHeld)};
 result.push(item);console.log(JSON.stringify(item));
}
fs.writeFileSync('runtime-aggregate.json',JSON.stringify(result,null,2));
