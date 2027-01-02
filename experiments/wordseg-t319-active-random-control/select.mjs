import fs from 'node:fs';import crypto from 'node:crypto';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const raw=read('../T311-vistec-train-source/cohort-raw-private.jsonl'),active=read('../T314-active-source-hard/review-map-private.jsonl'),prior=new Set([...active.map(x=>x.root),...read('../T312-human-long-anchored-silver/review-map-private.jsonl').map(x=>x.sourceFamily),...read('../T316-heterogeneous-silver/review-map-private.jsonl').map(x=>x.sourceFamily)]),blocked=new Set(JSON.parse(fs.readFileSync('../T312-human-long-anchored-silver/overlap-quarantine-private.json')));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function model(k){const p='../T274-width-oof/b20-f'+k+'-s6101-ep4',b=fs.readFileSync(p+'.bin'),cfg=JSON.parse(fs.readFileSync(p+'.json')),code=new Int8Array(b.buffer,b.byteOffset,8);return{cfg,weight:Int8Array.from(b.subarray(8),x=>code[x])}}
const models=[0,1,2].map(model);
function pred(k,f){const m=models[k];let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]&1048575];return +(Math.fround(sum*m.cfg.scale+m.cfg.bias)>-.3)}
function gaps(text){let a=[];for(const q of runs(text)){if(!q.thai)continue;const egc=new Set([...seg.segment(q.text)].map(x=>x.index));for(const {t,f}of features(q.text))if(egc.has(t))a.push({at:q.start+t,f})}return a}
const sampled=[];for(let k=0;k<3;k++){
 const rr=active.filter(r=>r.fold===k).sort((a,b)=>hash('319:active:'+a.id).localeCompare(hash('319:active:'+b.id))).slice(0,20);
 if(rr.length!==20)throw Error('count');for(const r of rr){const g=gaps(r.text).find(t=>t.at===r.at);if(!g)throw Error('gap');sampled.push({...r,pred:pred(k,g.f),rawLengthStratum:raw[r.row].stratum})}
}
const buckets=new Map();for(let i=0;i<raw.length;i++){const r=raw[i];if(blocked.has(r.id)||prior.has(r.sourceFamily))continue;const k=parseInt(hash('T314fold:'+r.sourceFamily).slice(0,8),16)%3;for(const g of gaps(r.text)){const y=pred(k,g.f),key=k+':'+r.stratum+':'+y,a=buckets.get(key)??[];a.push({row:i,root:r.sourceFamily,at:g.at,fold:k,pred:y,rank:hash('319:rand:'+r.id+':'+g.at),text:r.text});buckets.set(key,a);}}
for(const a of buckets.values())a.sort((a,b)=>a.rank.localeCompare(b.rank));
const taken=new Set,control=[];
for(const r of sampled){const key=r.fold+':'+r.rawLengthStratum+':'+r.pred,opts=buckets.get(key)??[];const m=opts.find(x=>!taken.has(x.root));if(!m)throw Error('matched random insufficient');taken.add(m.root);control.push({...m,id:hash('319blind:'+raw[m.row].id+':'+m.at).slice(0,24),matchActiveID:r.id});}
fs.writeFileSync('sampled-active-private.jsonl',sampled.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('random-map-private.jsonl',control.map(r=>JSON.stringify(r)).join('\n')+'\n');
control.sort((a,b)=>hash(a.id).localeCompare(hash(b.id)));fs.writeFileSync('raw-random.jsonl',control.map(r=>JSON.stringify({id:r.id,text:r.text,targetUTF16:r.at})).join('\n')+'\n');console.log('matched',control.length)
