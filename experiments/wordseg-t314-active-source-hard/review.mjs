import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),map=new Map(read('review-map-private.jsonl').map(r=>[r.id,r]));
const agg=[0,1,2].map(k=>({fold:k,rows:0,bothHigh:0,consensus:0,cuts:0,joins:0,strata:[0,1,2].map(i=>({stratum:i,rows:0,consensus:0,cuts:0,joins:0}))})),matrix=[[],[],[]],accepted=[];
for(let b=0;b<3;b++){
 const raw=read('raw-b'+b+'.jsonl'),A=new Map(read('review-b'+b+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+b+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||raw.length!==B.size)throw Error('inventory');
 for(const r of raw){const a=A.get(r.id),bb=B.get(r.id),o=map.get(r.id);
  if(!a||!bb||!o||r.text!==o.text||r.targetUTF16!==o.at||a.targetUTF16!==o.at||bb.targetUTF16!==o.at)throw Error('identity');
  const c=agg[o.fold],st=c.strata[o.stratum];c.rows++;st.rows++;
  if(!['high','uncertain'].includes(a.confidence)||!['high','uncertain'].includes(bb.confidence)||![0,1,null].includes(a.cut)||![0,1,null].includes(bb.cut))throw Error('schema');
  const high=a.confidence==='high'&&bb.confidence==='high'&&[0,1].includes(a.cut)&&[0,1].includes(bb.cut),eq=a.cut===bb.cut&&a.cut!==null;c.bothHigh+=+high;
  if(!(high&&eq))continue;c.consensus++;st.consensus++;c[a.cut?'cuts':'joins']++;st[a.cut?'cuts':'joins']++;
  let feat;for(const q of runs(r.text))if(q.thai&&o.at>=q.start&&o.at<q.end)for(const {t,f}of features(q.text))if(q.start+t===o.at){if(feat)throw Error('duplicate gap');feat=f.slice(0,41)}
  if(!feat||feat.length!==41)throw Error('legal gap');
  // S hard target; second column inert surrogate, no LONG inference.
  matrix[o.fold].push(a.cut,a.cut,...feat);accepted.push({fold:o.fold,sourceID:o.id,targetUTF16:o.at,shortLabel:a.cut,stratum:o.stratum});
 }
}
const gate=agg.every(c=>c.rows===90&&c.consensus>=45&&c.cuts>=10&&c.joins>=10);
const out={folds:agg,gate,totalAccepted:accepted.length,LcolumnInert:true};
fs.writeFileSync('review-aggregate.json',JSON.stringify(out,null,2)+'\n');fs.writeFileSync('accepted-private.jsonl',accepted.map(r=>JSON.stringify(r)).join('\n')+'\n');
for(let k=0;k<3;k++)fs.writeFileSync('new-hard-f'+k+'-private.u32',Buffer.from(new Uint32Array(matrix[k]).buffer));console.log(out);
