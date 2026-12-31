import fs from 'node:fs';import{createHash}from'node:crypto';const key=(r,run)=>createHash('sha256').update(JSON.stringify([r.source,r.text,run.start,run.end,run.text])).digest('hex');import {uncertainCuts,WEAK} from './weak-mask.mjs';import {featureMatrix,windows,runs,legal,FEATURES} from './features.mjs';
const read=n=>fs.readFileSync('data/'+n+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
for(const name of ['train','dev']){
 const rows=read(name),files=['x','y','mask','index','runs','morph','morphmask'].map(x=>fs.openSync('data/'+name+'.'+x+(x==='index'||x==='runs'?'.jsonl':'.bin'),'w'));
 let offset=0,runId=0,chars=0,illegal=0,count=0,auxcuts=0,uncertain=0;
 for(const r of rows){
  let off=0;const gold=new Set([0]);for(const t of r.tokens){off+=t.length;gold.add(off)}
  const ar=r.morphRanges||[],mgold=new Set(ar.flatMap(z=>z.boundaries));
  for(const run of runs(r.text)){
   if(!run.thai||run.text.length<2)continue;
   const s=run.text,n=s.length,x=featureMatrix(s,true),g=[0],mu=[0],amb=name==='train'&&WEAK.has(r.source)?uncertainCuts(s,gold,run.start):new Set();if(name==='train'&&r.verifiedCuts)for(const i of r.verifiedCuts)if(i>run.start&&i<run.end)amb.delete(i-run.start);for(let i=1;i<n;i++)if(gold.has(run.start+i)){g.push(i);if(!legal(s,i))illegal++}g.push(n);
   fs.writeSync(files[4],JSON.stringify({runId,n,gold:g,source:r.source,runKey:key(r,run)})+'\n');
   for(const w of windows(n)){
    const l=w.end-w.start,feat=x.subarray(w.start*FEATURES,w.end*FEATURES),y=new Uint8Array(l),mask=new Uint8Array(l),m=new Uint8Array(l),mm=new Uint8Array(l);
    for(let j=0;j<l;j++){const i=w.start+j,absolute=run.start+i;y[j]=gold.has(absolute)?1:0;mask[j]=(i>0&&i>=w.lo&&i<w.hi&&legal(s,i)&&!amb.has(i))?1:0;if(i>=w.lo&&i<w.hi&&amb.has(i))uncertain++;
      if(mask[j]&&ar.some(a=>absolute>=a.start&&absolute<=a.end)){mm[j]=1;m[j]=mgold.has(absolute)?1:0;auxcuts++}
    }
    for(const [k,b] of [[0,Buffer.from(feat.buffer,feat.byteOffset,feat.byteLength)],[1,y],[2,mask],[5,m],[6,mm]])fs.writeSync(files[k],Buffer.from(b));
    fs.writeSync(files[3],JSON.stringify({offset,length:l,pad:w.pad,runId,start:w.start,lo:w.lo,hi:w.hi,weight:r.weight,source:r.source,morphWeight:r.morphWeight??1})+'\n');
    offset+=l;count++;chars+=l
   }runId++
  }
 }
 for(const f of files)fs.closeSync(f);console.log(name,rows.length,runId,'runs',count,'windows',chars,'char instances',illegal,'illegal gold cuts',auxcuts,'aux labels',uncertain,'abstained weak boundary positions')
}
