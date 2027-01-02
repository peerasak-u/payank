import fs from 'node:fs';import crypto from 'node:crypto';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const raw=read('../T311-vistec-train-source/cohort-raw-private.jsonl'),long=read('../T311-vistec-train-source/cohort-long-private.jsonl');
const blocked=new Set(JSON.parse(fs.readFileSync('../T312-human-long-anchored-silver/overlap-quarantine-private.json')));
const prior=new Set([...read('../T312-human-long-anchored-silver/review-map-private.jsonl'),...read('../T316-heterogeneous-silver/review-map-private.jsonl')].map(r=>r.sourceFamily));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const models=[0,1,2].map(k=>['../T274-width-oof/b20','../T278-nested-distill-oof/weighted'].flatMap(p=>[6101,7103].map(s=>{
 const file=p+'-f'+k+'-s'+s+'-ep4',buf=fs.readFileSync(file+'.bin'),cfg=JSON.parse(fs.readFileSync(file+'.json'));if(buf.length!==1048584||cfg.bits!==20)throw Error('model');
 const code=new Int8Array(buf.buffer,buf.byteOffset,8),weight=Int8Array.from(buf.subarray(8),x=>code[x]);return{cfg,weight};
})));
function margin(m,f){let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]&1048575];return Math.fround(sum*m.cfg.scale+m.cfg.bias)+.3;}
const buckets=[0,1,2].map(()=>[[],[],[]]);const seg=new Intl.Segmenter('th',{granularity:'grapheme'});let validRows=0;
for(let i=0;i<raw.length;i++){
 const r=raw[i],l=long[i];if(r.id!==l.id||r.text!==l.text||l.longTokens.join('')!==r.text)throw Error('source');
 if(blocked.has(r.id)||prior.has(r.sourceFamily))continue;validRows++;
 const k=parseInt(hash('T314fold:'+r.sourceFamily).slice(0,8),16)%3;let at=0;const cut=new Set(l.longTokens.map(t=>(at+=t.length)));
 for(const q of runs(r.text)){if(!q.thai)continue;const egc=new Set([...seg.segment(q.text)].map(x=>x.index));
  for(const {t,f}of features(q.text)){if(!egc.has(t))continue;let gap=q.start+t,L=+cut.has(gap),m=models[k].map(m=>margin(m,f)),mean=m.reduce((a,b)=>a+b,0)/4;
   let str=-1;if(L&&m.filter(z=>z<=-.5).length>=2)str=0;
   else if(!L&&m.some(z=>z>=.5)&&m.some(z=>z<=-.5))str=1;
   else if(!L&&Math.abs(mean)<=.55)str=2;
   if(str<0)continue;buckets[k][str].push({row:i,at:gap,fold:k,stratum:str,root:r.sourceFamily,rank:hash('rank314:'+r.id+':'+gap+':'+k+':'+str)});
  }
 }
}
const agg={validRows,priorRoots:prior.size,counts:buckets.map(f=>f.map(a=>({gaps:a.length,roots:new Set(a.map(r=>r.root)).size}))),gate:true};
const map=[],taken=new Set;
for(let k=0;k<3;k++)for(let s=0;s<3;s++){
 const x=buckets[k][s].sort((a,b)=>a.rank.localeCompare(b.rank));let n=0;
 for(const r of x){if(taken.has(r.root))continue;taken.add(r.root);map.push({...r,text:raw[r.row].text,id:hash('blind314:'+raw[r.row].id+':'+r.at+':'+k).slice(0,24)});if(++n===30)break}
 if(n!==30)agg.gate=false;
}
agg.selected=map.length;fs.writeFileSync('selection-aggregate.json',JSON.stringify(agg,null,2)+'\n');console.log(agg);
if(!agg.gate)process.exit(0);
map.sort((a,b)=>hash(a.id).localeCompare(hash(b.id)));
fs.writeFileSync('review-map-private.jsonl',map.map(r=>JSON.stringify(r)).join('\n')+'\n');
for(let b=0;b<3;b++)fs.writeFileSync('raw-b'+b+'.jsonl',map.filter((_,i)=>i%3===b).map(r=>JSON.stringify({id:r.id,text:r.text,targetUTF16:r.at})).join('\n')+'\n');
