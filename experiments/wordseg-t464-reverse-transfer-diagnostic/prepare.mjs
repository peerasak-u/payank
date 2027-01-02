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
recs.sort((a,b)=>Buffer.compare(sha('T464:'+a.id),sha('T464:'+b.id))||a.offset-b.offset);
const support=[];
for(let held=0;held<3;held++){
 const old=u32(Q+'fold'+held+'-matrix-private.u32'),oldY=f32(Q+'fold'+held+'-hard-private.f32'),oldW=f32(Q+'fold'+held+'-weight-private.f32'),N=oldY.length;
 if(old.length!==43*N||oldW.length!==N)throw Error('old matrices');
 const fit=ids.filter(r=>r.fold!==held),he=ids.filter(r=>r.fold===held),strict=he.filter(r=>r.strict),roots=new Set(strict.map(r=>r.root)),fitRoots=new Set(fit.map(r=>r.root));if([...roots].some(r=>fitRoots.has(r)))throw Error('root leak');
 const trText=fit.map(r=>JSON.parse(raw[r.i]).text.normalize('NFC')).concat([...novel]).join('\0');let oov=0,short=0;
 for(const r of strict)for(const t of JSON.parse(raw[r.i]).tokens){if(t.trim()&&t.length<=3)short++;if(t.length>=7&&thai.test(t)&&!trText.includes(t.normalize('NFC')))oov++}
 support.push({held,heldRows:he.length,heldStrictRows:strict.length,heldStrictRoots:roots.size,longOOV:oov,shortWords:short,newTrusted:recs.length,classes,fitPositions:N});
}
const pass=classes.every(n=>n>=500)&&support.every(x=>x.heldStrictRows>=200&&x.heldStrictRoots>=150&&x.longOOV>=50);
fs.writeFileSync('readiness-aggregate.json',JSON.stringify({scope:'reverse transfer original FIT source-family grouped OOF; not independent',support,pass},null,2)+'\n',{flag:'wx'});if(!pass)process.exit(3);
for(let held=0;held<3;held++){
 const old=u32(Q+'fold'+held+'-matrix-private.u32'),oldY=f32(Q+'fold'+held+'-hard-private.f32'),oldW=f32(Q+'fold'+held+'-weight-private.f32'),N=oldY.length;
 const pools=[[],[]];for(let i=0;i<N;i++)pools[oldY[i]].push(i);
 const n=N+recs.length,matA=new Uint32Array(n*43),matR=new Uint32Array(n*43),y=new Float32Array(n),w=new Float32Array(n);matA.set(old);matR.set(old);y.set(oldY);w.set(oldW);let diff=0;
 for(let j=0;j<recs.length;j++){const r=recs[j],i=N+j,p=pools[r.y],k=p[Number(sha('T464-repeat:'+held+':'+r.id+':'+r.offset).readBigUInt64BE(0)%BigInt(p.length))];if(oldY[k]!==r.y)throw Error('class');matA.set(r.feat,i*43);matR.set(old.subarray(k*43,(k+1)*43),i*43);y[i]=r.y;w[i]=1;diff+=+(!matA.subarray(i*43,(i+1)*43).slice(2).every((v,j)=>v===matR[i*43+2+j]));}
 if(diff<recs.length*.5||!old.every((v,k)=>v===matA[k]&&v===matR[k])||!oldW.every((v,k)=>v===w[k]))throw Error('parity');
 for(const[name,v]of Object.entries({A:matA,R:matR,hard:y,weight:w}))fs.writeFileSync('fold'+held+'-'+name+'-private.'+(['A','R'].includes(name)?'u32':'f32'),Buffer.from(v.buffer),{flag:'wx'});
 support[held].differentRows=diff;
}
fs.writeFileSync('matched-aggregate.json',JSON.stringify({support,exactOldPrefix:true,matchedClassOrderAndFloat32Weights:true,appendedSecondFieldUnusedSentinel:4294967295},null,2)+'\n',{flag:'wx'});
