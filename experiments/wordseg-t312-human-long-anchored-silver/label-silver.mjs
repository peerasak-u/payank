import fs from 'node:fs';import crypto from 'node:crypto';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const raw=read('../T311-vistec-train-source/cohort-raw-private.jsonl'),long=read('../T311-vistec-train-source/cohort-long-private.jsonl');
const quarantine=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));if(raw.length!==1600||long.length!==1600)throw Error('source size');
const models=[0,1,2].map(k=>['../T274-width-oof/b20','../T278-nested-distill-oof/weighted'].flatMap(p=>[6101,7103].map(s=>{
 const file=p+'-f'+k+'-s'+s+'-ep4',buf=fs.readFileSync(file+'.bin'),cfg=JSON.parse(fs.readFileSync(file+'.json'));if(buf.length!==1048584||cfg.bits!==20)throw Error('model');
 const code=new Int8Array(buf.buffer,buf.byteOffset,8),weight=Int8Array.from(buf.subarray(8),x=>code[x]);return{cfg,weight};
})));
function margin(m,f){let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]&1048575];return Math.fround(sum*m.cfg.scale+m.cfg.bias)+.3;}
const counts=[0,1,2].map(()=>({legal:0,sourceLongCuts:0,accepted:[0,0,0],masked:0}));
const buffers=[[],[],[]],candidates=[0,1,2].map(()=>[[],[],[]]);
const rank=s=>crypto.createHash('sha256').update(s).digest('hex');
let rows=0;
for(let i=0;i<raw.length;i++){
 const r=raw[i],l=long[i];if(r.id!==l.id||r.text!==l.text||l.longTokens.join('')!==r.text||r.sourcePartition!=='train'||l.sourcePartition!=='train')throw Error('alignment');
 if(quarantine.has(r.id))continue;rows++;let at=0;const cut=new Set(l.longTokens.map(t=>(at+=t.length)));
 for(const q of runs(r.text)){if(!q.thai)continue;for(const {t,f}of features(q.text)){
 const gap=q.start+t,L=+cut.has(gap);
 for(let k=0;k<3;k++){
  const c=counts[k];c.legal++;c.sourceLongCuts+=L;
  const margins=models[k].map(m=>margin(m,f));const S=margins.every(z=>z>=1.2)?1:margins.every(z=>z<=-1.2)?0:-1;
  if(S<0||L>S){c.masked++;continue}
  const stratum=L?0:S?1:2;c.accepted[stratum]++;buffers[k].push(S,L,...f.slice(0,41));
  candidates[k][stratum].push({id:r.id,sourceFamily:r.sourceFamily,at:gap,text:r.text,stratum,fold:k,label:S,rank:rank('T312:'+k+':'+stratum+':'+r.id+':'+gap)})
 }
 }}
}
for(let k=0;k<3;k++){
 const b=new Uint32Array(buffers[k]);if(b.length!==counts[k].accepted.reduce((a,b)=>a+b,0)*43)throw Error('matrix');
 fs.writeFileSync('silver-f'+k+'-private.u32',Buffer.from(b.buffer));
}
const taken=new Set(),out=[];
for(let str=0;str<3;str++)for(let k=0;k<3;k++){
 const xs=candidates[k][str].sort((a,b)=>a.rank.localeCompare(b.rank));let n=0;
 for(const x of xs){if(taken.has(x.sourceFamily))continue;taken.add(x.sourceFamily);out.push(x);if(++n===10)break}
 if(n!==10)throw Error('insufficient unique roots');
}
out.sort((a,b)=>rank('blind:'+a.id+':'+a.at).localeCompare(rank('blind:'+b.id+':'+b.at)));
const map=out.map(x=>({...x,blindID:rank('id:'+x.id+':'+x.at+':'+x.fold).slice(0,24)}));
fs.writeFileSync('review-map-private.jsonl',map.map(x=>JSON.stringify(x)).join('\n')+'\n');
for(let b=0;b<3;b++)fs.writeFileSync('raw-b'+b+'.jsonl',map.filter((_,i)=>i%3===b).map(x=>JSON.stringify({id:x.blindID,text:x.text,targetUTF16:x.at})).join('\n')+'\n');
const agg={rows,quarantined:quarantine.size,folds:counts,reviewRows:map.length,reviewCounts:[30,30,30],fixedMargin:1.2};
fs.writeFileSync('labeling-aggregate.json',JSON.stringify(agg,null,2)+'\n');console.log(agg)
