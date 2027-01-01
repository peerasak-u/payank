import fs from'node:fs';import{N,geometry,vector}from'./refine-features.mjs';
const R=process.env.PAYANK_WORKDIR||process.cwd(),P=process.env.T48_PACKAGE;const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=read(R+'/quality-t23-refine/train.jsonl'),E=read(R+'/t18-repair-data/dev.jsonl'),part=JSON.parse(fs.readFileSync(R+'/arena-t35-grammar-boundary-encoder/partition-private.json'));
const{createModel}=await import(P+'/runtime.mjs'),{runs,syllableFeatures}=await import(P+'/base/syllable-features.mjs'),cfg=JSON.parse(fs.readFileSync(P+'/result.json')),m=createModel(cfg,fs.readFileSync(P+'/weights.bin'));
function extract(k,corpus,ids){const fd=fs.openSync(k+'-private.f32','w'),buf=new Float32Array(4096*(N+5));let u=0,n=0;const features=new Float32Array(N);
 for(const idx of ids){const r=corpus[idx];if(r.tokens.join('')!==r.text)throw Error('gold mismatch');let off=0;const start=new Set(),len=new Uint16Array(r.text.length);
 for(const w of r.tokens){start.add(off);let v=Math.min(4,Math.max(1,Math.ceil(w.length/3)));for(let p=off;p<off+w.length;p++)len[p]=v;off+=w.length}
 for(const q of runs(r.text)){if(!q.thai||q.text.length<2)continue;const f=syllableFeatures(q.text),z=m.boundary(q.text,f);for(let j=0;j<z.length;j++)z[j]-=cfg.threshold;const g=geometry(q.text,z,f.sy);
  for(let t=1;t<z.length;t++){if(!Number.isFinite(z[t]))continue;const p=q.start+t;buf[u++]=idx;buf[u++]=p;buf[u++]=+start.has(p);buf[u++]=len[p]-1;buf[u++]=z[t];buf.set(vector(q.text,z,f.sy,g,t,features),u);u+=N;n++;if(u===buf.length){fs.writeSync(fd,Buffer.from(buf.buffer));u=0}}
 }}if(u)fs.writeSync(fd,Buffer.from(buf.buffer,0,u*4));fs.closeSync(fd);console.log(k,n)}
extract('train',rows,part.train);extract('fit',E,part.fit);extract('held',E,part.held);
