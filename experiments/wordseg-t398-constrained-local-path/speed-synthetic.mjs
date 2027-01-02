import fs from'node:fs';import crypto from'node:crypto';import{pathToFileURL}from'node:url';import{performance}from'node:perf_hooks';import{unpackWeights}from'./unpack8.mjs';
import{decode}from'./local.mjs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const R='../T393-adjacent-word-compatibility/',rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json')),sha=s=>crypto.createHash('sha256').update(s).digest();
const root='synthetic-packages',pack=JSON.parse(fs.readFileSync(root+'-aggregate.json')).packages,pol=['6101','7103','rounded'],med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],out=[];
for(const p of pol){
 const base=[];
 for(let f=0;f<3;f++){
  const d=root+'/'+p+'-source'+f+'-base',raw=fs.readFileSync(R+'source'+f+'-'+p+'-dense-private.bin'),w=new Int8Array(raw.buffer,raw.byteOffset,raw.length),c=JSON.parse(fs.readFileSync(d+'/result.json')),dec=unpackWeights(fs.readFileSync(d+'/weights.rans'));
  if(dec.length!==w.length||!dec.every((v,j)=>v===w[j]))throw Error('packed dense parity');
  base[f]={packed:await import(pathToFileURL(process.cwd()+'/'+d+'/runtime.mjs')),direct:createModel(c,w)};
 }
 for(let o=0;o<3;o++){
  const synth=JSON.parse(fs.readFileSync('synthetic-'+p+'-outer'+o+'-private.json')),sample=JSON.parse(fs.readFileSync('sample-'+p+'-outer'+o+'-private.json')),candidate=[];
  if(sample.length!==100||!synth.weights.some(x=>x!==0))throw Error('sample/head');
  for(let f=0;f<3;f++)if(f!==o){
   const tag=p+'-source'+f+'-outer'+o+'-candidate',d=root+'/'+tag;
   for(const [n,h]of Object.entries(pack[tag].manifest))if(crypto.createHash('sha256').update(fs.readFileSync(d+'/'+n)).digest('hex')!==h)throw Error('manifest');
   candidate[f]=await import(pathToFileURL(process.cwd()+'/'+d+'/runtime.mjs'));
  }
  // Exact baseline and candidate packaged vs independently applied direct local decoding for sample.
  for(const {i,f}of sample){
   if(f===o||fold[i]===o||fold[i]===f||sha('T398-cert:'+String(roots[i]))[0]%5===0)throw Error('sample leak');
   const text=rows[i].text,b=base[f].direct.tokenize(text),bp=base[f].packed.tokenize(text),a=candidate[f].tokenize(text);
   if(b.join('')!==text||a.join('')!==text||JSON.stringify(b)!==JSON.stringify(bp))throw Error('native parity');
   const cut=new Set();let loc=0;for(const t of b){loc+=t.length;cut.add(loc)}cut.delete(text.length);
   if(!/[.ฯ]/u.test(text))for(const rr of runs(text))if(rr.thai){const z=base[f].direct.boundary(rr.text),d=decode(z,rr.text,synth.weights,synth.meanL,synth.meanR);for(const c of [...cut])if(rr.start<c&&c<rr.end)cut.delete(c);for(const c of d)if(c>0&&c<rr.text.length)cut.add(c+rr.start)}
   const q=[0,...[...cut].sort((a,b)=>a-b),text.length],want=q.slice(1).map((b,j)=>text.slice(q[j],b));if(JSON.stringify(want)!==JSON.stringify(a))throw Error('integrated parity');
  }
  const time=a=>{let t=performance.now();for(const {i,f}of sample)(a?candidate[f]:base[f].packed).tokenize(rows[i].text);return performance.now()-t};
  for(let i=0;i<4;i++)for(const a of i%2?[1,0]:[0,1])time(a);
  const pairs=[];for(let j=0;j<15;j++){let q=[];for(const a of j%2?[1,0]:[0,1])q[a]=time(a);pairs.push(q)}
  const ratio=med(pairs.map(q=>q[1]/q[0])),packages=[0,1,2].filter(f=>f!==o).map(f=>{const x=pack[p+'-source'+f+'-outer'+o+'-candidate'];return {source:f,bytes:x.bytes,addedBytes:x.addedBytes}});
  let pass=ratio<=1.25&&packages.every(x=>x.bytes<=100000&&x.addedBytes<=5000);
  const item={policy:p,outerExcluded:o,baseMs:med(pairs.map(q=>q[0])),candidateMs:med(pairs.map(q=>q[1])),pairedMedianRatio:ratio,packages,parity:100,pass};out.push(item);console.log(item);
 }
}
fs.writeFileSync('prefit-speed-aggregate.json',JSON.stringify({scope:'Actual packed nonzero synthetic candidate and native, strict fit-root source-only calibration raw text sample, no score or cert/held access. 4 warmup and 15 alternating pairs, no retest.',pools:out,allPass:out.every(x=>x.pass)},null,2)+'\n');
console.log('ALL PASS',out.every(x=>x.pass));
