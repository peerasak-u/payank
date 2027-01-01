import fs from 'node:fs';
const P=process.env.PAYANK_WORKDIR||process.cwd(), {runs,legal}=await import(P+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs');
const data=fs.readFileSync('before-legal-private.jsonl','utf8').trim().split('\n').map(JSON.parse),accepted=[],bad=[],sum={rows:data.length,legal:0,rejected:0,byPartition:{},shortCuts:0,longCuts:0,criterionDiff:0};
const cuts=t=>{let k=0,s=new Set;for(const a of t){k+=a.length;s.add(k)}return s};
for(const r of data){const short=cuts(r.tokens),long=cuts(r.longTokens),illegal=[];let n=0;
 for(const q of runs(r.text)){if(!q.thai)continue;for(let t=1;t<q.text.length;t++){if(!legal(q.text,t)){if(short.has(q.start+t)||long.has(q.start+t))illegal.push(q.start+t);continue}n++;sum.shortCuts+=+short.has(q.start+t);sum.longCuts+=+long.has(q.start+t);sum.criterionDiff+=+(short.has(q.start+t)!==long.has(q.start+t))}}
 if(illegal.length){bad.push({id:r.id,source:r.source,illegal,row:r});sum.rejected++;continue}
 accepted.push({...r,legalPositions:n});sum.legal++;sum.byPartition[r.partition]=(sum.byPartition[r.partition]||0)+1
}
fs.writeFileSync('dataset-final-private.jsonl',accepted.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('illegal-private.jsonl',bad.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('legal-aggregate.json',JSON.stringify(sum,null,2)+'\n');console.log(JSON.stringify(sum));
