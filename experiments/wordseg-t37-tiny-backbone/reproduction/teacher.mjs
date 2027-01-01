import fs from'node:fs';
const R=process.env.PAYANK_WORKDIR||process.cwd(),P=R+'/arena-t25-nodict-contrast/package',read=f=>fs.readFileSync(P+'/'+f);
const{createExpertModel}=await import(P+'/runtime.mjs'),{runs}=await import(P+'/base/syllable-features.mjs');
const cfg=JSON.parse(read('result.json')),m=createExpertModel(cfg,read('experts.bin'),read('router.bin'),JSON.parse(read('base/result.json')),read('base/weights.bin'));
const rows=fs.readFileSync(R+'/quality-t23-refine/train.jsonl','utf8').trim().split('\n').map(JSON.parse),part=JSON.parse(fs.readFileSync(R+'/arena-t26-lexical-dropout/partition-private.json'));const fd=fs.openSync('teacher-private.bin','w');let buf=Buffer.alloc(12*4096),n=0,u=0;
for(const idx of part.train){for(const q of runs(rows[idx].text)){if(!q.thai||q.text.length<2)continue;const{z,delta}=m.boundary(q.text);for(let t=1;t<z.length;t++){if(!Number.isFinite(z[t]))continue;buf.writeUInt32LE(idx,u);buf.writeUInt32LE(q.start+t,u+4);buf.writeFloatLE(z[t]+cfg.lambda*delta[t]-cfg.threshold,u+8);u+=12;n++;if(u===buf.length){fs.writeSync(fd,buf);u=0}}}}
if(u)fs.writeSync(fd,buf.subarray(0,u));fs.closeSync(fd);console.log('teacher positions',n);
