import fs from 'node:fs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
const ids=JSON.parse(fs.readFileSync('../T446-capacity-ceiling/rows-private.json')),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),texts=ids.map(r=>JSON.parse(raw[r.i]).text);
const pack=JSON.parse(fs.readFileSync('pack-aggregate.json')),result={scope:'FIT-only raw agreement and online training logs; no gold or held scoring',rows:texts.length,checks:0,seeds:{}};
for(const seed of [6101,7103]){
 let base=null,records={};for(const arm of ['D','R','F','U']){
  const name=arm+'-s'+seed+'-ep16',b=fs.readFileSync(name+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=JSON.parse(fs.readFileSync('packages/'+name+'/result.json')),d=createModel(cfg,w),p=await import('./packages/'+name+'/runtime.mjs');
  const pred=[];for(const t of texts){const a=d.tokenize(t),v=p.tokenize(t);if(a.join('')!==t||JSON.stringify(a)!==JSON.stringify(v))throw Error('pack parity');pred.push(JSON.stringify(a));result.checks++}
  if(arm==='D')base=pred;
  const log=fs.readFileSync(arm+'-s'+seed+'-private.log','utf8'),m=log.match(/ ep 16 loss ([\d.eE+-]+) trainAccuracy ([\d.eE+-]+) codeChanges \d+ updates (\d+)/);if(!m||+m[3]!==55243)throw Error('train log');
  const q=pack.arms[name],value={bytes:q.bytes,wordSequenceAgreement:pred.filter((a,i)=>a===base[i]).length/texts.length,onlineLoss:+m[1],onlineAccuracy:+m[2]};
  records[arm]=value;
 }
 for(const arm of ['R','F','U']){let v=records[arm],d=records.D;v.sizeReduction=1-v.bytes/d.bytes;v.lossDelta=v.onlineLoss-d.onlineLoss;v.accuracyDelta=v.onlineAccuracy-d.onlineAccuracy;v.mechanismPass=v.sizeReduction>=.15&&v.lossDelta<=.01&&v.accuracyDelta>=-.005&&v.wordSequenceAgreement>=.95;}
 result.seeds[String(seed)]=records;
}
result.pass={R:Object.values(result.seeds).every(x=>x.R.mechanismPass),F:Object.values(result.seeds).every(x=>x.F.mechanismPass),U:Object.values(result.seeds).every(x=>x.U.mechanismPass)};
fs.writeFileSync('verify-aggregate.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result,null,2))
