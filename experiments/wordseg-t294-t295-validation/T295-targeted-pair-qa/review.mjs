import fs from 'node:fs';import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';import{features}from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),map=new Map(read('map-private.jsonl').map(r=>[r.blindID,r])),accepted=[],pairs=new Map();let rows=0,agree=0,allHigh=0,exact=0;const result=[];
for(let k=0;k<2;k++){
 const raw=read('raw-batch'+k+'.jsonl'),A=new Map(read('review-b'+k+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+k+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||A.size!==B.size)throw Error('review IDs');
 let q={batch:k,rows:raw.length,bothHigh:0,reviewerAgree:0,pass:0};
 for(const r of raw){const x=A.get(r.id),y=B.get(r.id),o=map.get(r.id);if(!x||!y||!o||x.targetUTF16!==r.targetUTF16||y.targetUTF16!==r.targetUTF16||o.targetUTF16!==r.targetUTF16||o.text!==r.text)throw Error('identity');
  const high=x.confidence==='high'&&y.confidence==='high'&&(x.cut===0||x.cut===1)&&(y.cut===0||y.cut===1),eq=x.cut===y.cut&&x.cut!==null,ok=high&&eq&&x.cut===o.expectedCut;
  q.bothHigh+=+high;q.reviewerAgree+=+eq;q.pass+=+ok;rows++;allHigh+=+high;agree+=+eq;exact+=+ok;
  const a=pairs.get(o.pairID)??[];a.push({o,ok});pairs.set(o.pairID,a)
 }
 result.push(q)
}
const keys=new Set(),buf=[];
for(const [pair,rr]of pairs){if(rr.length!==2||new Set(rr.map(r=>r.o.expectedCut)).size!==2||rr[0].o.matchKey!==rr[1].o.matchKey)throw Error('pair');
 if(!rr.every(r=>r.ok))continue;const key=rr[0].o.matchKey;if(keys.has(key))throw Error('duplicate key');keys.add(key);
 for(const {o}of rr){const at=o.targetUTF16;if(o.text.slice(at-2,at+2)!==key)throw Error('match');let feat;
  for(const run of runs(o.text)){if(!run.thai||at<=run.start||at>=run.end)continue;for(const {t,f}of features(run.text))if(t+run.start===at){if(feat)throw Error('duplicate position');feat=f.slice(0,41)}}
  if(!feat||feat.length!==41)throw Error('legal target');accepted.push({id:o.blindID,text:o.text,targetUTF16:at,shortLabel:o.expectedCut,pairID:pair});buf.push(o.expectedCut,o.expectedCut,...feat)
 }
}
const gate=keys.size>=20;
fs.writeFileSync('accepted-private.jsonl',accepted.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('new-positions-private.u32',Buffer.from(Uint32Array.from(buf).buffer));
const out={rows,reviewerAgree:agree,allHigh,reviewerBothHighAuthorExact:exact,totalPairs:pairs.size,acceptedPairs:keys.size,acceptedPositions:accepted.length,gate,batches:result};fs.writeFileSync('review-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out);
