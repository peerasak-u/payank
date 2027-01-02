import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const map=new Map(read('review-map-private.jsonl').map(r=>[r.blindID,r])),agg=[0,1,2].map(i=>({stratum:i,rows:0,bothHigh:0,agree:0,matching:0,opposite:0}));
for(let b=0;b<3;b++){
 const raw=read('raw-b'+b+'.jsonl'),A=new Map(read('review-b'+b+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+b+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||raw.length!==B.size)throw Error('review identity count');
 for(const r of raw){
  const a=A.get(r.id),bb=B.get(r.id),o=map.get(r.id);
  if(!a||!bb||!o||r.text!==o.text||r.targetUTF16!==o.at||a.targetUTF16!==o.at||bb.targetUTF16!==o.at)throw Error('identity');
  const c=agg[o.stratum];c.rows++;
  if(!['high','uncertain'].includes(a.confidence)||!['high','uncertain'].includes(bb.confidence)||![0,1,null].includes(a.cut)||![0,1,null].includes(bb.cut))throw Error('schema');
  const high=a.confidence==='high'&&bb.confidence==='high'&&[0,1].includes(a.cut)&&[0,1].includes(bb.cut),agree=a.cut===bb.cut&&a.cut!==null;
  c.bothHigh+=+high;c.agree+=+agree;
  if(high&&agree){c.matching+=+(a.cut===o.label);c.opposite+=+(a.cut!==o.label);}
 }
}
const pass=agg.filter(x=>x.rows===30&&x.matching>=27).map(x=>x.stratum),gate=pass.length>=2&&pass.includes(2)&&(pass.includes(0)||pass.includes(1));
const out={strata:agg,passingStrata:pass,gate};fs.writeFileSync('review-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
