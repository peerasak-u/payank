import fs from'node:fs';import crypto from'node:crypto';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),u32=p=>{let b=fs.readFileSync(p);return new Uint32Array(b.buffer,b.byteOffset,b.length/4)},f32=p=>{let b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};
const P='../T460-open-vocabulary-authoring/',Q='../T449-duration-full-fit/',gate=J(P+'annotation-aggregate.json');if(!gate.pass||!J(P+'long-oov-support-aggregate.json').pass)throw Error('T460 both gates required');const rows=read(P+'short-train-private.jsonl'),authors=['A','B','C','D'];
if(rows.length!==gate.admitted||rows.reduce((n,r)=>n+r.trustedPositions.length,0)!==gate.trusted)throw Error('admitted integrity');
const old=u32(Q+'fit-matrix-private.u32'),oldY=f32(Q+'fit-hard-private.f32'),oldW=f32(Q+'fit-weight-private.f32'),fitRows=J('../T446-capacity-ceiling/rows-private.json'),N=oldY.length;
if(N!==55243||old.length!==43*N||oldW.length!==N)throw Error('old FIT');
const rawOld=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),oldText=fitRows.map(r=>JSON.parse(rawOld[r.i]).text.normalize('NFC')).join('\0'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,sha=s=>crypto.createHash('sha256').update(s).digest(),support=[],data=[];
const span=t=>t.filter(x=>x.trim());
for(const held of authors){
 const tr=rows.filter(r=>r.author!==held),he=rows.filter(r=>r.author===held),hs=he.filter(r=>r.strict),trRoots=new Set(tr.map(r=>r.root)),heRoots=new Set(he.map(r=>r.root));if([...heRoots].some(x=>trRoots.has(x)))throw Error('root leak');
 const trText=oldText+'\0'+tr.map(r=>r.text.normalize('NFC')).join('\0');let oov=0,shortWords=0,goldCuts=0;
 for(const r of hs){if(r.shortTokens.join('')!==r.text)throw Error('strict held');goldCuts+=r.shortTokens.length-1;for(const t of span(r.shortTokens)){if(t.length<=3)shortWords++;if(t.length>=7&&thai.test(t)&&!trText.includes(t.normalize('NFC')))oov++;}}
 const recs=[],classes=[0,0];
 for(const r of tr){
  const pos=new Map(r.trustedPositions.map(v=>[v.offset,v]));if(pos.size!==r.trustedPositions.length||(!r.strict&&Object.hasOwn(r,'shortTokens')))throw Error('partial invariant');
  const masked=new Set(r.maskedPositions);
  let n=0;for(const run of runs(r.text))if(run.thai)for(const{t,f}of features(run.text)){const k=run.start+t,v=pos.get(k);if(!v)continue;if(masked.has(k)||f.length<41||![0,1].includes(v.S))throw Error('feature or trusted');recs.push({id:r.id,offset:k,feat:[v.S,0xffffffff,...f.slice(0,41)],y:v.S});classes[v.S]++;n++}
  if(n!==pos.size)throw Error('trusted replay');
 }
 recs.sort((a,b)=>Buffer.compare(sha('T463:'+a.id),sha('T463:'+b.id))||a.offset-b.offset);
 support.push({held,heldRows:he.length,heldStrictRows:hs.length,heldStrictRoots:new Set(hs.map(r=>r.root)).size,longOOV:oov,shortWords,goldCuts,fitRows:tr.length,fitRoots:trRoots.size,newTrusted:recs.length,heldTrusted:he.reduce((n,r)=>n+r.trustedPositions.length,0),classes});
 data.push({held,recs});
}
const pass=support.every(v=>v.heldStrictRows>=20&&v.heldStrictRoots>=10&&v.longOOV>=12&&v.newTrusted>=3000&&v.classes.every(n=>n>=500));
fs.writeFileSync('readiness-aggregate.json',JSON.stringify({scope:'long open-vocabulary synthetic leave-author-out diagnostic; no held prediction',support,pass},null,2)+'\n',{flag:'wx'});console.log({support,pass});if(!pass)process.exit(3);
const pools=[[],[]];for(let i=0;i<N;i++)pools[oldY[i]].push(i);if(pools.some(x=>!x.length))throw Error('control pool');
for(const {held,recs}of data){const n=N+recs.length,matA=new Uint32Array(n*43),matR=new Uint32Array(n*43),y=new Float32Array(n),w=new Float32Array(n);matA.set(old);matR.set(old);y.set(oldY);w.set(oldW);let diff=0;
 for(let j=0;j<recs.length;j++){const r=recs[j],i=N+j,p=pools[r.y],u=Number(sha('T463-repeat:'+held+':'+r.id+':'+r.offset).readBigUInt64BE(0)%BigInt(p.length)),k=p[u];if(oldY[k]!==r.y||r.feat[1]!==0xffffffff)throw Error('class/sentinel');matA.set(r.feat,i*43);matR.set(old.subarray(k*43,(k+1)*43),i*43);y[i]=r.y;w[i]=1;diff+=+(!matA.subarray(i*43,(i+1)*43).slice(2).every((v,j)=>v===matR[i*43+2+j]));}
 if(diff<recs.length*.5||!old.every((v,k)=>v===matA[k]&&v===matR[k])||!oldW.every((v,k)=>v===w[k]))throw Error('nontriviality');
 for(const[name,v]of Object.entries({A:matA,R:matR,hard:y,weight:w}))fs.writeFileSync('fold'+held+'-'+name+'-private.'+(['A','R'].includes(name)?'u32':'f32'),Buffer.from(v.buffer),{flag:'wx'});
 support.find(r=>r.held===held).differentRows=diff;
}
fs.writeFileSync('matched-aggregate.json',JSON.stringify({support,exactOldPrefix:true,matchedClassOrderAndFloat32Weights:true,appendedSecondFieldUnusedSentinel:4294967295},null,2)+'\n',{flag:'wx'});
