import fs from'node:fs';import{createHash}from'node:crypto';
import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const cache=process.argv[2],read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p));
const P=json('partition-private.json'),pairs=json(cache+'/pairs-private.json'),R=read('../t23-refine-data/train.jsonl'),E=read('../t18-repair-data/dev.jsonl'),S=json('fit-selection.json');
const trainWords=new Set;for(const i of P.train)for(const w of R[i].tokens)trainWords.add(w);
function spans(tok){let a=0,o=new Map;for(const w of tok){const b=a+w.length;if(w.trim())o.set(a+':'+b,w);a=b}return o}
function full(tokenize,ids){
 const counts={},A={n:0,matched:0,predicted:0,gold:0,exactRows:0},known={correct:0,total:0},unknown={correct:0,total:0};
 for(const i of ids){const r=E[i],t=tokenize(r.text);if(t.join('')!==r.text)throw Error('lossless');const p=spans(t),g=spans(r.tokens);let n=0;
 for(const[k,w]of g){const yes=p.has(k);n+=yes;if(w.length>=3&&/^[ก-ฮะ-ฺเ-๎]+$/u.test(w)){const a=trainWords.has(w)?known:unknown;a.correct+=yes;a.total++}}
 const a=counts[r.source]??=[0,0,0];a[0]+=n;a[1]+=p.size;a[2]+=g.size;A.n++;A.matched+=n;A.predicted+=p.size;A.gold+=g.size;A.exactRows+=+(n===g.size&&n===p.size)}
 const V=Object.values(counts);return {...A,micro:2*A.matched/(A.gold+A.predicted),macro:V.reduce((s,[a,b,c])=>s+2*a/(b+c),0)/V.length,known:{...known,recall:known.correct/known.total},unknown:{...unknown,recall:unknown.correct/unknown.total}}
}
const cutset=t=>{let p=0,C=new Set([0]);for(const w of t){p+=w.length;C.add(p)}return C};
function pairRuntime(model,fold){
 let cut=0,join=0,both=0,bothExact=0,rank=0,tie=0,n=0;const groups={},kinds={};
 const scoreAt=(text,pos)=>{for(const run of runs(text))if(run.thai&&run.start<pos&&pos<run.end)return model.boundary(run.text)[pos-run.start];throw Error('no score at focal position')};
 for(const r of pairs){const p=P.pairs[r.id];if(p.split!==fold)continue;const c=P.contexts[p.plus],d=P.contexts[p.minus],pc=model.tokenize(c.text),pd=model.tokenize(d.text);if(pc.join('')!==c.text||pd.join('')!==d.text)throw Error('roundtrip');
  let C=cutset(pc),D=cutset(pd),a=C.has(c.a+p.offset),b=!D.has(d.a+p.offset);cut+=a;join+=b;both+=a&&b;
  const exact=(C,c)=>C.has(c.a)&&C.has(c.b)&&JSON.stringify([...C].filter(x=>c.a<x&&x<c.b).map(x=>x-c.a))===JSON.stringify(c.cuts);
  bothExact+=exact(C,c)&&exact(D,d);const zp=scoreAt(c.text,c.a+p.offset),zm=scoreAt(d.text,d.a+p.offset);rank+=zp>zm;tie+=zp===zm;n++;
  const g=groups[c.familyGroup]??=[0,0];g[0]+=a&&b;g[1]++;const k=kinds[p.kind]??={pairs:0,cutCorrect:0,joinCorrect:0,bothCorrect:0,rankCorrect:0,families:new Set};k.pairs++;k.cutCorrect+=a;k.joinCorrect+=b;k.bothCorrect+=a&&b;k.rankCorrect+=zp>zm;k.families.add(c.familyGroup);
 }
 for(const v of Object.values(kinds))v.families=v.families.size;const G=Object.values(groups);return {pairs:n,cutCorrect:cut,joinCorrect:join,bothCorrect:both,bothRate:both/n,bothContextsAllInternalCutsAndEndpointsExact:bothExact,rankCorrect:rank,rankTie:tie,groupMacroBoth:G.reduce((s,[a,b])=>s+a/b,0)/G.length,relatedGroups:G.length,byKind:kinds}
}
const result=[],parity=[];
for(const a of S.arms){
 const dir='./package-'+a.arm+'/',man=json('frozen-'+a.arm+'.json');let n=0;
 for(const[p,h]of Object.entries(man.files)){const b=fs.readFileSync(dir+p);if(createHash('sha256').update(b).digest('hex')!==h)throw Error('hash');n+=b.length}if(n!==man.rawBytes||n>1440000)throw Error('size');
 const {createModel}=await import(dir+'runtime.mjs'),wb=fs.readFileSync(dir+'weights.bin'),model=createModel(a,wb),w=new Int8Array(wb.buffer,wb.byteOffset,wb.length),record={arm:a.arm,size:n,independentFit:full(model.tokenize,P.fit),independentHeld:full(model.tokenize,P.held),pairFit:pairRuntime(model,'fit'),pairHeld:pairRuntime(model,'held')};result.push(record);console.log(JSON.stringify(record));
 const groups=[];
 for(const fold of ['fit','held']){
  const b=fs.readFileSync(cache+'/'+fold+'.u32'),d=new Uint32Array(b.buffer,b.byteOffset,b.length/4);let row=-1,z,ok=0,max=0,len=0;
  for(let k=0;k<d.length;k+=84){const i=d[k],t=d[k+1];if(row!==i){row=i;z=new Float32Array(E[i].text.length).fill(-Infinity);for(const run of runs(E[i].text))if(run.thai)z.set(model.boundary(run.text),run.start)}let s=0;for(let j=0;j<81;j++)s+=w[d[k+3+j]];const expected=Math.fround(Math.fround(s*a.scale)+a.bias);max=Math.max(max,Math.abs(expected-z[t]));ok+=+((expected>a.threshold)===(z[t]>a.threshold));len++}
  if(ok!==len||max>1e-5)throw Error('parity '+a.arm+' '+fold);groups.push({fold,positions:len,exactDecisions:ok,maxScoreDifference:max});
 }
 // Focal score parity from frozen extracted feature vectors vs actual JS model.
 let focalCompared=0,focalExactDecisions=0,focalMax=0;
 for(const r of pairs){const p=P.pairs[r.id];for(const side of ['plus','minus']){
  const c=P.contexts[p[side]],pos=c.a+p.offset,run=runs(c.text).find(x=>x.thai&&x.start<pos&&pos<x.end);if(!run)throw Error('pair run');
  const got=model.boundary(run.text)[pos-run.start];let x=0;for(const f of r[side])x+=w[f];
  const expected=Math.fround(Math.fround(x*a.scale)+a.bias);
  focalCompared++;focalExactDecisions+=(expected>a.threshold)===(got>a.threshold);focalMax=Math.max(focalMax,Math.abs(expected-got));
 }}
 if(focalCompared!==focalExactDecisions||focalMax>1e-5)throw Error('focal parity');
 parity.push({arm:a.arm,groups,focal:{positions:focalCompared,exactDecisions:focalExactDecisions,maxScoreDifference:focalMax}})
}
const t25=(await import('../arena-t25-nodict-contrast/package/node-loader.mjs')).tokenize;result.push({arm:'T25-reference',independentFit:full(t25,P.fit),independentHeld:full(t25,P.held),note:'Previously trained on many source rows of new paired holdout; no comparable OOV pair score.'});
fs.writeFileSync('runtime-aggregate.json',JSON.stringify(result,null,2));fs.writeFileSync('parity-aggregate.json',JSON.stringify(parity,null,2));
