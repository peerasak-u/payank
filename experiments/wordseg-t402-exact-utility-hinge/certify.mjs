import fs from'node:fs';import crypto from'node:crypto';
import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const fit=JSON.parse(fs.readFileSync('fit-aggregate.json'));if(fit.noProtectionDifference||!JSON.parse(fs.readFileSync('oracle-aggregate.json')).allProtectedOraclePass)throw Error('oracle/no-op gate failed');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const sha=s=>crypto.createHash('sha256').update(s).digest(),cert=roots.map(r=>sha('T402-cert:'+String(r))[0]%5===0),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,pol=['6101','7103','rounded'],arms=['native','bce','plain','protected'],lev=[-127,-80,-48,-24,0,16,32,64];
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k&&!cert[i]).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function dense(stem){const b=fs.readFileSync(stem+'.bin'),c=JSON.parse(fs.readFileSync(stem+'.json')),l=new Int8Array(b.buffer,b.byteOffset,8);if(c.bits!==20||!lev.every((x,i)=>x===l[i])||b.length!==8+(1<<20))throw Error('checkpoint');delete c.bits;c.threshold=-.3;return {w:Int8Array.from(b.subarray(8),i=>l[i]),c}}
function rounded(a,b){if(a.c.scale!==b.c.scale)throw Error('scale');const table=new Int8Array(383);for(let z=-254;z<=128;z++)table[z+254]=lev.slice().sort((x,y)=>Math.abs(z-2*x)-Math.abs(z-2*y)||Math.abs(x)-Math.abs(y)||x-y)[0];return{w:Int8Array.from(a.w,(x,i)=>table[x+b.w[i]+254]),c:{scale:a.c.scale,bias:(a.c.bias+b.c.bias)/2,threshold:-.3}}}
const models=pol.map(()=>[0,1,2].map(()=>[])),identity=[];
for(let k=0;k<3;k++)for(const a of arms){
 const s=[6101,7103].map(seed=>dense(a==='native'?'../T399-expected-word-ratio/replay-f'+k+'-s'+seed+'-ep4':a+'-f'+k+'-s'+seed+'-step8')),r=rounded(s[0],s[1]);
 if(a==='native'){const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin');if(!Buffer.from(r.w.buffer).equals(b)||JSON.stringify(r.c)!==JSON.stringify(JSON.parse(fs.readFileSync(f+'-config.json'))))throw Error('native rounded exact')}
 for(let pi=0;pi<3;pi++){const x=pi<2?s[pi]:r;models[pi][k].push({...x,model:createModel(x.c,x.w),parity:0,tokenChecks:0})}
}
for(let pi=0;pi<3;pi++)for(let k=0;k<3;k++){
 const [,b,r,c]=models[pi][k];identity.push({policy:pol[pi],fold:k,plainProtectedWeightsAndConfigExact:Buffer.from(r.w.buffer).equals(Buffer.from(c.w.buffer))&&JSON.stringify(r.c)===JSON.stringify(c.c),bceProtectedExact:Buffer.from(b.w.buffer).equals(Buffer.from(c.w.buffer))&&JSON.stringify(b.c)===JSON.stringify(c.c)})
}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at+':'+(at+t.length),t]);at+=t.length}return a}
function cuts(tokens){let at=0,s=new Set();for(const t of tokens){at+=t.length;s.add(at)}s.delete(at);return s}
const data=pol.map(()=>[0,1,2].map(()=>({rows:0,roots:new Set(),arms:arms.map(()=>({counts:Array(9).fill(0),changedRoots:new Set()}))})));
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(!cert[i]||/[.ฯ]/u.test(r.text)||[...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 if(r.partition!=='train'||r.tokens.join('')!==r.text)throw Error('train text');const g=spans(r.tokens),gs=g.filter(([_,t])=>t.length<=3),gc=cuts(r.tokens);
 const fby=runs(r.text).filter(v=>v.thai).map(v=>({text:v.text,features:[...features(v.text)]}));
 for(let f=0;f<3;f++)if(f!==k){
  const oo=g.filter(([_,t])=>t.length>=7&&thai.test(t)&&novel(f,t));
  for(let pi=0;pi<3;pi++){
   const q=data[pi][f];q.rows++;q.roots.add(roots[i]);let base;
   for(let a=0;a<arms.length;a++){
    const m=models[pi][f][a],p=m.model.tokenize(r.text),tok=JSON.stringify(p);if(p.join('')!==r.text)throw Error('roundtrip');m.tokenChecks++;
    if(a===0)base=tok;else if(tok!==base)q.arms[a].changedRoots.add(roots[i]);
    for(const run of fby){const z=m.model.boundary(run.text);if(z.filter(Number.isFinite).length!==run.features.length)throw Error('legal parity');for(const{t,f}of run.features){let sum=0;for(let j=0;j<31;j++)sum+=m.w[f[j]];if(z[t]!==Math.fround(sum*m.c.scale+m.c.bias))throw Error('native direct score parity');m.parity++}}
    const ps=new Set(spans(p).map(v=>v[0])),pc=cuts(p),c=[g.filter(([x])=>ps.has(x)).length,ps.size,g.length,oo.filter(([x])=>ps.has(x)).length,oo.length,gs.filter(([x])=>ps.has(x)).length,gs.length,[...pc].filter(x=>!gc.has(x)).length,[...gc].filter(x=>!pc.has(x)).length];
    for(let j=0;j<c.length;j++)q.arms[a].counts[j]+=c[j];
   }
  }
 }
}
const result=[];
for(let pi=0;pi<3;pi++)for(let k=0;k<3;k++){
 const q=data[pi][k],all=q.arms.map(({counts:c,changedRoots})=>({counts:c,changedRoots:changedRoots.size,Word:200*c[0]/(c[1]+c[2]),OOV:100*c[3]/c[4],short:100*c[5]/c[6],extras:c[7],misses:c[8]})),b=all[0],c=all[3];
 const delta={Word:c.Word-b.Word,OOV:c.OOV-b.OOV,short:c.short-b.short,miss:c.misses-b.misses};
 const gate={support:c.counts[4]>=100&&c.counts[6]>=1000,changedRoots:c.changedRoots>=20,Word:delta.Word>=.02,OOV:delta.OOV>=.10,short:delta.short>=0,miss:delta.miss<=0};
 result.push({policy:pol[pi],outerExcluded:k,rows:q.rows,roots:q.roots.size,arms:Object.fromEntries(arms.map((a,i)=>[a,all[i]])),delta,gate,pass:Object.values(gate).every(Boolean)})
}
const output={scope:'Strict dot-free original-source auxiliary certificate roots only, excluded from auxiliary updates but seen by native base BCE. OOV is auxiliary-fit-root raw novelty, NOT independent or base OOV. No actual outer-fold rows scored by their excluded fold model, no official/retired/independent held. All same-row arms.',pools:result,identity,parity:models.map((p,pi)=>p.map((f,k)=>f.map((m,a)=>({policy:pol[pi],excluded:k,arm:arms[a],parity:m.parity,tokenChecks:m.tokenChecks})))),allCertificatePass:result.every(q=>q.pass)};
fs.writeFileSync('certificate-aggregate.json',JSON.stringify(output,null,2)+'\n');console.log(result.map(q=>[q.policy,q.outerExcluded,q.delta,q.gate,q.pass]));console.log('allCertificatePass',output.allCertificatePass);
