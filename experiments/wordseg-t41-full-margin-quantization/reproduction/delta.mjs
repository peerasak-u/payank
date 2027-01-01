import fs from'node:fs';
const R=process.env.PAYANK_WORKDIR||process.cwd(),P=process.env.T39_PACKAGE,read=f=>fs.readFileSync(P+'/'+f);
const{createExpertModel}=await import(P+'/runtime.mjs'),{runs}=await import(P+'/base/syllable-features.mjs'),cfg=JSON.parse(read('result.json')),m=createExpertModel(cfg,read('experts.bin'),read('router.bin'),JSON.parse(read('base/result.json')),read('base/weights.bin'));
const rows=fs.readFileSync(R+'/quality-t23-refine/train.jsonl','utf8').trim().split('\n').map(JSON.parse),part=JSON.parse(fs.readFileSync(R+'/arena-t26-lexical-dropout/partition-private.json'));const fd=fs.openSync('delta-private.bin','w');let buf=Buffer.alloc(4096*12),u=0,n=0;
for(const idx of part.train){for(const q of runs(rows[idx].text)){if(!q.thai||q.text.length<2)continue;const{z,delta}=m.boundary(q.text);for(let t=1;t<z.length;t++){if(!Number.isFinite(z[t]))continue;buf.writeUInt32LE(idx,u);buf.writeUInt32LE(q.start+t,u+4);buf.writeFloatLE(cfg.lambda*delta[t],u+8);u+=12;n++;if(u===buf.length){fs.writeSync(fd,buf);u=0}}}}
if(u)fs.writeSync(fd,buf.subarray(0,u));fs.closeSync(fd);console.log('delta positions',n);
