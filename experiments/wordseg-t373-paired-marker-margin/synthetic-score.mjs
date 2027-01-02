import fs from 'node:fs';import crypto from 'node:crypto';import {createModel}from '../T274-width-oof/runtime-20/runtime.mjs';import {protectInitials}from '../T358-dotted-initial-shape/shape.mjs';import {gatedInitials}from '../T371-context-initial-gate/gate.mjs';import {features,score,threshold}from '../T371-context-initial-gate/features.mjs';
const accepted=[['T370','../T370-marker-training-consensus/accepted-private.jsonl'],['T374','../T374-marker-training-consensus/accepted-private.jsonl']].flatMap(([pool,f])=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse).map(r=>({...r,pool})));const mapping=JSON.parse(fs.readFileSync('pair-folds-private.json'));
function index(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T371-family-v1:'+id).digest('hex'))%3n)}
function hasSpan(tokens,a,b){let at=0;for(const t of tokens){if(at===a&&at+t.length===b)return true;at+=t.length}return false}
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,raw=fs.readFileSync(f+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(f+'-config.json')),blob=fs.readFileSync('fold'+k+'-gate-private.bin'),gate={scale:blob.readFloatLE(1024),bias:blob.readFloatLE(1028)},w=new Int8Array(blob.buffer,blob.byteOffset,1024);
 return{model:createModel(cfg,new Int8Array(raw.buffer,raw.byteOffset,raw.length)),gate,w}});
const empty=()=>({positive:0,negative:0,baseTP:0,ruleTP:0,gateTP:0,baseFP:0,ruleFP:0,gateFP:0,gateAddedTP:0,ruleAddedTP:0,gateAddedFP:0,ruleAddedFP:0,confidenceTP:0,confidenceFP:0});const stat=[0,1,2].map(empty),byPool={T370:empty(),T374:empty()};
for(const r of accepted){const k=mapping[r.pool+':'+r.cohort+':'+r.pairFamily],m=models[k],base=m.model.tokenize(r.text),rule=protectInitials(r.text,base),gate=gatedInitials(r.text,base,m.gate,m.w),s=stat[k],a=r.targetStart,b=r.targetEnd,y=+r.targetWhole;
 if([base,rule,gate].some(x=>x.join('')!==r.text))throw Error('roundtrip');
 const p=[base,rule,gate].map(x=>+hasSpan(x,a,b)),conf=score(m.gate,m.w,features(r.text,a,b))>=threshold;
 for(const s of [stat[k],byPool[r.pool]]){if(y){s.positive++;s.baseTP+=p[0];s.ruleTP+=p[1];s.gateTP+=p[2];s.ruleAddedTP+=p[1]&&!p[0];s.gateAddedTP+=p[2]&&!p[0];s.confidenceTP+=conf}
 else{s.negative++;s.baseFP+=p[0];s.ruleFP+=p[1];s.gateFP+=p[2];s.ruleAddedFP+=p[1]&&!p[0];s.gateAddedFP+=p[2]&&!p[0];s.confidenceFP+=conf}}
}
const total=Object.fromEntries(Object.keys(stat[0]).map(key=>[key,stat.reduce((s,x)=>s+x[key],0)]));
const pass=total.gateTP>total.baseTP&&total.gateAddedTP>=.7*total.ruleAddedTP&&total.gateAddedFP===0&&Object.values(byPool).every(s=>s.gateAddedFP===0)&&stat.every(s=>s.gateTP>=s.baseTP);
fs.writeFileSync('synthetic-aggregate.json',JSON.stringify({folds:stat,total,byPool,gate:pass},null,2)+'\n');console.log({folds:stat,total,byPool,gate:pass})
