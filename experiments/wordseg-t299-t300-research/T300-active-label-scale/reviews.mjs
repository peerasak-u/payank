import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),m=new Map(read('selection-map-private.jsonl').map(r=>[r.id,r])),q=[],corrections=[];
for(let k=0;k<3;k++){
 const raw=read('raw-fold'+k+'.jsonl'),A=new Map(read('review-f'+k+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-f'+k+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||A.size!==B.size)throw Error('review IDs');
 const d={fold:k,rows:raw.length,reviewerAgree:0,bothHigh:0,consensusHigh:0,keptOriginal:0,corrected:0,old0to1:0,old1to0:0};
 for(const r of raw){const a=A.get(r.id),b=B.get(r.id),o=m.get(r.id);if(!a||!b||!o||o.fold!==k||o.text!==r.text||[a,b,o].some(x=>x.targetUTF16!==r.targetUTF16))throw Error('identity');
  const eq=a.cut===b.cut&&(a.cut===0||a.cut===1),high=a.confidence==='high'&&b.confidence==='high'&&(a.cut===0||a.cut===1)&&(b.cut===0||b.cut===1);d.reviewerAgree+=+eq;d.bothHigh+=+high;if(!(high&&eq))continue;
  d.consensusHigh++;if(a.cut===o.originalCut){d.keptOriginal++;continue}
  d.corrected++;d[o.originalCut===0?'old0to1':'old1to0']++;corrections.push({fold:k,row:o.row,index:o.index,old:o.originalCut,new:a.cut});
 }
 q.push(d)
}
const prior=JSON.parse(fs.readFileSync('../T298-targeted-active-label-audit/corrections-private.json')),all=[...prior,...corrections];if(new Set(all.map(x=>x.index)).size!==all.length||new Set(all.map(x=>x.row)).size!==all.length)throw Error('duplicate correction');const out={scope:'High-confidence two blind target-only agreement; actual legacy S corrections proposed, original rows and held gold immutable.',folds:q,totalSelected:q.reduce((s,x)=>s+x.rows,0),newCorrectionCount:corrections.length,priorCorrectionCount:prior.length,correctionCount:all.length,trainGate:all.length>=80};fs.writeFileSync('review-aggregate.json',JSON.stringify(out,null,2)+'\n');fs.writeFileSync('corrections-private.json',JSON.stringify(all)+'\n');console.log(out)
