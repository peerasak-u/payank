import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),raw=read('../T311-vistec-train-source/cohort-raw-private.jsonl'),long=read('../T311-vistec-train-source/cohort-long-private.jsonl');
const blocked=new Set(JSON.parse(fs.readFileSync('../T312-human-long-anchored-silver/overlap-quarantine-private.json')));
const models=[0,1,2].map(k=>['../T274-width-oof/b20','../T278-nested-distill-oof/weighted'].flatMap(p=>[6101,7103].map(s=>{
 const file=p+'-f'+k+'-s'+s+'-ep4',buf=fs.readFileSync(file+'.bin'),cfg=JSON.parse(fs.readFileSync(file+'.json'));if(buf.length!==1048584||cfg.bits!==20)throw Error('model');
 const code=new Int8Array(buf.buffer,buf.byteOffset,8),weight=Int8Array.from(buf.subarray(8),x=>code[x]);return{cfg,weight};
})));
function margin(m,f){let sum=0;for(let j=0;j<31;j++)sum+=m.weight[f[j]&1048575];return Math.fround(sum*m.cfg.scale+m.cfg.bias)+.3;}
const F=[[],[],[]],M=[[],[],[]],seg=new Intl.Segmenter('th',{granularity:'grapheme'}),fd=fs.openSync('runs-private.jsonl','w');
for(let i=0;i<raw.length;i++){
 const r=raw[i],l=long[i];if(r.id!==l.id||r.text!==l.text||l.longTokens.join('')!==r.text||r.sourcePartition!=='train')throw Error('source');
 if(blocked.has(r.id))continue;let at=0;const cut=new Set(l.longTokens.map(t=>(at+=t.length)));
 for(const q of runs(r.text)){if(!q.thai)continue;const egc=new Set([...seg.segment(q.text)].map(x=>x.index)),x=Array.from({length:q.text.length},(_,i)=>q.text.charCodeAt(i)-0xe00);
  if(x.some(i=>i<=0||i>=96))throw Error('Thai vocab');
  const pos=[0,1,2].map(()=>x.map(()=>-1));
  for(const {t,f}of features(q.text)){if(!egc.has(t)||cut.has(q.start+t))continue;
   for(let k=0;k<3;k++){const m=models[k].map(m=>margin(m,f)),S=m.every(z=>z>=1.2)?1:m.every(z=>z<=-1.2)?0:-1;if(S<0)continue;
    pos[k][t]=M[k].length/2;M[k].push(i,q.start+t);F[k].push(S,0,...f.slice(0,41));
   }
  }
  if(pos.some(a=>a.some(x=>x>=0)))fs.writeSync(fd,JSON.stringify({x,pos})+'\n');
 }
}
fs.closeSync(fd);for(let k=0;k<3;k++){
 fs.writeFileSync('sparse-f'+k+'-private.u32',Buffer.from(new Uint32Array(F[k]).buffer));
 fs.writeFileSync('location-f'+k+'-private.u32',Buffer.from(new Uint32Array(M[k]).buffer));
 console.log(k,M[k].length/2)
}
