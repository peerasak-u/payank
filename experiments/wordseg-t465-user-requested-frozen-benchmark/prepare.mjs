import fs from'node:fs';import crypto from'node:crypto';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),u32=p=>{let b=fs.readFileSync(p);return new Uint32Array(b.buffer,b.byteOffset,b.length/4)},f32=p=>{let b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};

const P='../T456-short-only-authoring/',Q='../T446-capacity-ceiling/',gate=J(P+'annotation-aggregate.json');if(!gate.pass)throw Error('T456 gate');
const rows=read(P+'short-train-private.jsonl'),ids=J(Q+'rows-private.json'),oldRead=J(Q+'readiness-aggregate.json'),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,sha=s=>crypto.createHash('sha256').update(s).digest();
if(!oldRead.pass||rows.length!==268||gate.trusted!==15481||ids.length!==1821||rows.reduce((n,r)=>n+r.trustedPositions.length,0)!==gate.trusted)throw Error('scope');
const novel=new Set(rows.map(r=>r.text.normalize('NFC')));if(ids.some(x=>novel.has(JSON.parse(raw[x.i]).text.normalize('NFC'))))throw Error('exact overlap');
const recs=[],classes=[0,0];for(const r of rows){
 const pos=new Map(r.trustedPositions.map(v=>[v.offset,v])),mask=new Set(r.maskedPositions);let n=0;
 for(const run of runs(r.text))if(run.thai)for(const{t,f}of features(run.text)){const k=run.start+t,v=pos.get(k);if(!v)continue;if(mask.has(k)||f.length<41||![0,1].includes(v.S))throw Error('trusted');recs.push({id:r.id,offset:k,feat:[v.S,0xffffffff,...f.slice(0,41)],y:v.S});classes[v.S]++;n++}
 if(n!==pos.size)throw Error('trusted replay');
}
recs.sort((a,b)=>Buffer.compare(sha('T465:'+a.id),sha('T465:'+b.id))||a.offset-b.offset);

const old=u32('../T449-duration-full-fit/fit-matrix-private.u32'),oldY=f32('../T449-duration-full-fit/fit-hard-private.f32'),oldW=f32('../T449-duration-full-fit/fit-weight-private.f32'),N=oldY.length;
if(N!==55243||old.length!==N*43||oldW.length!==N)throw Error('prefix');
const n=N+recs.length,A=new Uint32Array(43*n),Y=new Float32Array(n),W=new Float32Array(n);A.set(old);Y.set(oldY);W.set(oldW);
for(let j=0;j<recs.length;j++){const r=recs[j],i=N+j;A.set(r.feat,i*43);Y[i]=r.y;W[i]=1}
if(!old.every((v,i)=>A[i]===v)||!oldW.every((v,i)=>W[i]===v)||recs.length!==15481)throw Error('prefix');
for(const[name,v]of Object.entries({matrix:A,hard:Y,weight:W}))fs.writeFileSync('fit-'+name+'-private.'+(name==='matrix'?'u32':'f32'),Buffer.from(v.buffer),{flag:'wx'});
fs.writeFileSync('readiness-aggregate.json',JSON.stringify({original:N,newTrusted:recs.length,classes,oldPrefix:true,seed:6101,total:n,fitOnly:true},null,2)+'\n',{flag:'wx'});
