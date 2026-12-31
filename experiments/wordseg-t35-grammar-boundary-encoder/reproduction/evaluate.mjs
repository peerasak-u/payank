import fs from'node:fs';import{createHash}from'node:crypto';import{runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const json=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),cache=process.argv[2],P=json('partition-private.json'),R=read('../quality-t23-refine/train.jsonl'),E=read('../t18-repair-data/dev.jsonl'),A=json('fit-selection.json');
const known=new Set;for(const i of P.train)for(const w of R[i].tokens)known.add(w);
const targets=new Map;for(const g of P.groups)for(const i of g.goldRows){const S=targets.get(i)||new Set;S.add(g.target);targets.set(i,S)}
function spans(t){let a=0,M=new Map;for(const w of t){const b=a+w.length;if(w.trim())M.set(a+':'+b,w);a=b}return M}
function full(tok,rows,ids,family){
 let C={n:0,matched:0,predicted:0,gold:0,exact:0},src={},knownC={matched:0,total:0},unknownC={matched:0,total:0},focal={matched:0,total:0};
 for(const i of ids){const r=rows[i],t=tok(r.text);if(t.join('')!==r.text)throw Error('roundtrip');const P=spans(t),G=spans(r.tokens);let m=0;for(const [k,w]of G){const y=P.has(k);m+=y;if(w.length>=3&&/^[ก-ฮะ-ฺเ-๎]+$/u.test(w)){const a=known.has(w)?knownC:unknownC;a.total++;a.matched+=y}if(family&&targets.get(i)?.has(w)){focal.total++;focal.matched+=y}}
 const a=src[r.source]??=[0,0,0];a[0]+=m;a[1]+=P.size;a[2]+=G.size;C.n++;C.matched+=m;C.predicted+=P.size;C.gold+=G.size;C.exact+=+(m===P.size&&m===G.size)}
 const V=Object.values(src),rate=x=>x.total?x.matched/x.total:null;
 return{...C,micro:2*C.matched/(C.predicted+C.gold),macro:V.reduce((s,[a,b,c])=>s+2*a/(b+c),0)/V.length,known:{...knownC,recall:rate(knownC)},unknown:{...unknownC,recall:rate(unknownC)},focal:{...focal,recall:rate(focal)}}
}
const result=[],parity=[];
for(const a of A.arms){
 const dir='./package-'+a.arm+'/',m=json('frozen-'+a.arm+'.json');let size=0;for(const[f,h]of Object.entries(m.files)){const b=fs.readFileSync(dir+f);size+=b.length;if(createHash('sha256').update(b).digest('hex')!==h)throw Error('hash')}if(size!==m.rawBytes||size>1440000)throw Error('size');
 const {createModel}=await import(dir+'runtime.mjs'),wb=fs.readFileSync(dir+'weights.bin'),w=new Int8Array(wb.buffer,wb.byteOffset,wb.length),model=createModel(a,wb);
 const record={arm:a.arm,size,independentFit:full(model.tokenize,E,P.fit,false),independentHeld:full(model.tokenize,E,P.held,false),familyFit:full(model.tokenize,R,P.familyFit,true),familyHeld:full(model.tokenize,R,P.familyHeld,true)};result.push(record);console.log(JSON.stringify(record));
 const groups=[],slots=a.arm==='base'?Array.from({length:41},(_,i)=>4+i):a.arm==='geometry'?Array.from({length:65},(_,i)=>4+i):[...Array.from({length:41},(_,i)=>4+i),...Array.from({length:24},(_,i)=>69+i)];
 for(const [fold,records]of [['fit',E],['held',E],['familyFit',R],['familyHeld',R]]){
  const b=fs.readFileSync(cache+'/'+fold+'.u32'),d=new Uint32Array(b.buffer,b.byteOffset,b.length/4);let row=-1,z,max=0,exact=0,n=0;
  for(let k=0;k<d.length;k+=93){const i=d[k],t=d[k+1];if(i!==row){row=i;z=new Float32Array(records[i].text.length).fill(-Infinity);for(const run of runs(records[i].text))if(run.thai)z.set(model.boundary(run.text),run.start)}
   let q=0;for(const j of slots)q+=w[d[k+j]];const expected=Math.fround(Math.fround(q*a.scale)+a.bias),got=z[t];max=Math.max(max,Math.abs(expected-got));exact+=+((expected>a.threshold)===(got>a.threshold));n++}
  if(exact!==n||max>1e-5)throw Error('parity '+a.arm+' '+fold+' '+max+' '+exact+'/'+n);groups.push({fold,positions:n,exactDecisions:exact,maxScoreDifference:max});
 }
 parity.push({arm:a.arm,groups})
}
const t25=(await import('../arena-t25-nodict-contrast/package/node-loader.mjs')).tokenize;result.push({arm:'T25-reference',independentFit:full(t25,E,P.fit,false),independentHeld:full(t25,E,P.held,false),note:'T25 previously exposed to original hard corpus family rows; family OOV comparison not valid.'});
fs.writeFileSync('runtime-aggregate.json',JSON.stringify(result,null,2));fs.writeFileSync('parity-aggregate.json',JSON.stringify(parity,null,2));
