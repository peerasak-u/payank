import fs from'node:fs';import crypto from'node:crypto';import{createModel}from'./base/runtime.mjs';import{runs}from'./base/syllable-features.mjs';import{localFeatures,NF}from'./features.mjs';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f));const raw=read('../t23-refine-data/train.jsonl'),rows=raw.toString().trim().split('\n').map(JSON.parse);
if(sha(raw)!=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2')throw Error('T23 SHA');
const bw=read('base/weights.bin'),cfg=json('base/result.json');if(sha(bw)!=='7a10f79c9cefdc5ace1d56bd16e025c439b2d681198f03efbc58b5d3a48fac6f')throw Error('T26 criterion backbone identity');const base=createModel(cfg,bw);
const categories=['cohesion','names','function','mixed'],fam=r=>r.familyId??r.family,cat=r=>categories.findIndex(x=>r.source===('authored-t22-'+x)||r.source===('authored-t23-'+x));
const heldFamilies=new Set();for(const x of categories){const f=[...new Set(rows.filter(r=>r.source==='authored-t23-'+x).map(fam))].sort((a,b)=>sha('expert-new-family-v1'+a).localeCompare(sha('expert-new-family-v1'+b)));if(f.length<8)throw Error('insufficient family groups');for(const v of f.slice(0,4))heldFamilies.add(v)}
const held=rows.filter(r=>heldFamilies.has(fam(r))),norm=s=>s.normalize('NFKC').replace(/\s+/gu,'').toLowerCase(),heldNorm=new Set(held.map(r=>norm(r.text)));
fs.writeFileSync('new-held-meta.jsonl',held.map(r=>JSON.stringify({familyId:fam(r),source:r.source,textSha256:sha(r.text)})).join('\n')+'\n');fs.writeFileSync('new-held-private.jsonl',held.map(r=>JSON.stringify(r)).join('\n')+'\n');
const dev=read('../t11-expanded-data/dev.jsonl');const d=new Set(dev.toString().trim().split('\n').map(JSON.parse).map(r=>norm(r.text)));
const curated=new Set(['authored-t4-curated','authored-t5-curated','authored-t7-curated']);const chosen=rows.filter(r=>(r.qualityReviewed||curated.has(r.source))&&!heldFamilies.has(fam(r))&&!heldNorm.has(norm(r.text))&&!d.has(norm(r.text)));
const seen=new Set(),counts={},fd=fs.openSync('train.bin','w');fs.writeSync(fd,Buffer.alloc(4));let n=0,real=0;
for(const r of chosen){
 if(seen.has(r.text))continue;seen.add(r.text);const category=cat(r),cuts=new Set();let p=0;for(const t of r.tokens){p+=t.length;cuts.add(p)}if(p!==r.text.length)throw Error('text reconstruction');
 for(const q of runs(r.text)){if(!q.thai||q.text.length<2)continue;const z=base.boundary(q.text),features=localFeatures(q.text);
  const b=Buffer.alloc(features.length*(16+2*NF));let o=0;
  for(const f of features){if(!Number.isFinite(z[f.t]))throw Error('legal parity');b.writeFloatLE(z[f.t]-cfg.threshold,o);b.writeUInt32LE(cuts.has(q.start+f.t)?1:0,o+4);b.writeInt32LE(category,o+8);b.writeFloatLE(category<0?.6:1,o+12);for(let i=0;i<NF;i++)b.writeUInt16LE(f.f[i],o+16+i*2);o+=16+NF*2;n++;counts[category]=(counts[category]??0)+1}
  fs.writeSync(fd,b)
 }
 real++
}
const b=Buffer.alloc(4);b.writeUInt32LE(n);fs.writeSync(fd,b,0,4,0);fs.closeSync(fd);
const report={heldRows:held.length,heldFamilies:heldFamilies.size,heldMetaSha:sha(read('new-held-meta.jsonl')),chosenRows:real,positions:n,categoryCounts:counts,trainSha:sha(raw),baseSha:sha(bw),binarySha:sha(read('train.bin'))};fs.writeFileSync('prepare.json',JSON.stringify(report,null,2));console.log(report)
