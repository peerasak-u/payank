import fs from'node:fs';import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';import{features,N}from'./features-fast.mjs';
const dir=process.argv[2],read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),hard=read('../t23-refine-data/train.jsonl'),natural=read('../t18-repair-data/dev.jsonl'),contrast=JSON.parse(fs.readFileSync('contrast-private.json'));
const prior=new Set;for(const f of ['../arena-t26-lexical-dropout/partition-private.json','../arena-t27-counterfactual/partition-private.json','../arena-t28-native-indic/partition-private.json','../arena-t29-marker-stratified/partition-private.json'])for(const g of JSON.parse(fs.readFileSync(f)).groups)for(const q of g.signatures)prior.add(q);
const shortPrior=new Set;for(const f of ['synthetic-held-private.jsonl','synthetic-fit-private.jsonl'])for(const r of read('../arena-t29-loan-contrast/'+f)){if(r.target.length>=5){for(let j=0;j+5<=r.target.length;j++)prior.add(r.target.slice(j,j+5))}else if(r.target.length>=3)shortPrior.add(r.target)}
const overlapsPrior=t=>{for(const s of shortPrior)if(t.includes(s))return true;for(let j=0;j+5<=t.length;j++)if(prior.has(t.slice(j,j+5)))return true;return false};
const wanted=new Set(contrast.filter(r=>r.fold==='train').map(r=>r.cue+':'+(r.kind==='cut'?1:0)));
const replay={};for(const k of wanted)replay[k]=[];
function emit(name,rows,training=false){
 const fd=fs.openSync(dir+'/'+name+'.u32','w'),block=4096,buf=new Uint32Array(block*(N+3));let n=0,used=0;
 for(let id=0;id<rows.length;id++){
  const r=rows[id];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');
  const cuts=new Set;let end=0;for(const w of r.tokens){end+=w.length;cuts.add(end)}
  const high=training&&(r.qualityReviewed||r.source.startsWith('authored-')||r.source.includes('reviewed'))&&!overlapsPrior(r.text);
  for(const q of runs(r.text)){if(!q.thai||q.text.length<2)continue;
   for(const{t,f}of features(q.text)){
    const at=q.start+t,y=+cuts.has(at);buf[used++]=id;buf[used++]=at;buf[used++]=y;buf.set(f,used);used+=N;n++;
    if(high){const k=q.text.slice(t-1,t+1)+':'+y;if(wanted.has(k)&&replay[k].length<512)replay[k].push({id,t:at,y,f});}
    if(used===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));used=0}
   }
  }
 }
 if(used)fs.writeSync(fd,Buffer.from(buf.buffer,0,used*4));fs.closeSync(fd);console.log(name,n);
}
emit('hard',hard,true);emit('natural',natural);
const focal=[];
for(let i=0;i<contrast.length;i++){const r=contrast[i];let z=null;
 for(const q of runs(r.text))if(q.thai&&q.start<r.cutPosition&&r.cutPosition<q.end){for(const{t,f}of features(q.text))if(q.start+t===r.cutPosition)z=f}
 if(!z)throw Error('missing focal position');focal.push({row:i,fold:r.fold,kind:r.kind,cue:r.cue,y:+(r.kind==='cut'),f:z});
}
const selected=[],miss={};const rotation={};for(const r of focal.filter(x=>x.fold==='train')){const k=r.cue+':'+r.y,pool=replay[k];if(!pool?.length){miss[k]=(miss[k]||0)+1;continue}const j=rotation[k]||0;rotation[k]=j+1;selected.push({contrast:r,replay:pool[j%pool.length]})}
fs.writeFileSync(dir+'/focal-private.json',JSON.stringify({selected,focal}));
const summary={matchedTrainExamples:selected.length,unmatchedTrainExamples:Object.values(miss).reduce((a,b)=>a+b,0),matchedCut:selected.filter(r=>r.contrast.y).length,matchedJoin:selected.filter(r=>!r.contrast.y).length,replayCandidatePositions:Object.values(replay).reduce((a,b)=>a+b.length,0),replaySourcePolicy:'reviewed/authored pinned hard only, no prior diagnostic signatures in chosen texts; exact same grapheme pair & focal label; equal count'};
fs.writeFileSync('replay-aggregate.json',JSON.stringify(summary,null,2));console.log(summary)
