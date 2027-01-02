import fs from'node:fs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{stageOnly}from '../T388-hybrid-token-context/features.mjs';import{sepFeatures,attachFeatures}from './features.mjs';import{reachable}from '../T381-marker-premerge-routing/route.mjs';import{markerArcs}from './route.mjs';
const D='../T394-factor-support-extension/',rows=fs.readFileSync(D+'combined-consensus-private.jsonl','utf8').trim().split('\n').map(JSON.parse);if(rows.length!==518||!JSON.parse(fs.readFileSync(D+'combined-consensus-aggregate.json')).gate)throw Error('readiness');
function model(k){const p='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(p+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(p+'-config.json'));return createModel(c,new Int8Array(b.buffer,b.byteOffset,b.length))}
function has(t,a,b){let at=0;for(const x of t){if(at===a&&at+x.length===b)return true;at+=x.length}return false}
const out=[];
for(let k=0;k<3;k++){
 const M=model(k),S=[],A=[],C=[],pairs=new Map();
 for(const r of rows){if(r.fold===k)continue;const f=r.f,z=trace(M,r.text);if(!reachable(z,r.text,f.s,f.e))continue;
  S.push({y:+!f.y,group:r.coarsestGroup,features:[...sepFeatures(r.text,f.s,f.e,z.pre)]});
  for(let j=0;j<f.attachment.length;j++){const q=f.attachment[j];if(q.label===null)continue;A.push({y:q.label,group:r.coarsestGroup,features:[...attachFeatures(r.text,f.s,f.e,z.pre,j,q.end-q.start-1,f.attachment.length)]})}
  const a=pairs.get(r.group)??[];a.push({r,z,error:has(z.tokens,f.s,f.e)!==!!f.y});pairs.set(r.group,a)
 }
 let cp=0;
 for(const pair of pairs.values()){if(pair.length!==2)continue;const neg=pair.find(x=>!x.r.f.y);if(!neg||!neg.r.f.attachment.every(x=>x.label===1)||!pair.some(x=>x.error))continue;cp++;for(const {r,z}of pair)C.push({y:r.f.y,group:r.coarsestGroup,features:[...stageOnly(r.text,r.f.s,r.f.e,z.pre)]})}
 for(const [arm,x]of [['sep',S],['attach',A],['control',C]])fs.writeFileSync(arm+'-f'+k+'-train-private.jsonl',x.map(r=>JSON.stringify(r)).join('\n')+'\n');
 out.push({fold:k,sepPos:S.filter(x=>x.y).length,sepNeg:S.filter(x=>!x.y).length,A1:A.filter(x=>x.y).length,A0:A.filter(x=>!x.y).length,controlPairs:cp})
}
fs.writeFileSync('prepare-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
