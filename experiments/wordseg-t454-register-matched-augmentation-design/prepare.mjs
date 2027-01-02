import fs from 'node:fs';import crypto from 'node:crypto';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),u32=p=>{const b=fs.readFileSync(p);return new Uint32Array(b.buffer,b.byteOffset,b.length/4)},f32=p=>{const b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};
const P='../T453-original-register-authoring/',Q='../T449-duration-full-fit/',gate=J(P+'annotation-aggregate.json'),rows=read(P+'strict-train-private.jsonl'),authors=['A','B','C','D'];
if(!gate.pass||rows.length!==gate.strictRows)throw Error('T453 strict-only gate must pass');
const old=u32(Q+'fit-matrix-private.u32'),oldY=f32(Q+'fit-hard-private.f32'),oldW=f32(Q+'fit-weight-private.f32'),fitRows=J('../T446-capacity-ceiling/rows-private.json'),knownOld=oldY.length;
if(knownOld!==55243||old.length!==43*knownOld||oldW.length!==knownOld)throw Error('old fit');
const t440=J('../T440-signature-density-design/membership-private.json').fit, RN=J('../rebuild/row-counts-private.json'), oldMask=new Set(fitRows.map(r=>r.i)),mark440=fs.readFileSync('../T440-signature-density-design/fit-mark-private.u8'),m440=u32('../T440-signature-density-design/fit-matrix-private.u32');
const oldMark=new Uint8Array(knownOld);let at=0,z=0;
for(const i of t440){let n=RN[i];if(oldMask.has(i)){if(!m440.subarray(at*43,(at+n)*43).every((v,k)=>v===old[z*43+k]))throw Error('matrix replay');oldMark.set(mark440.subarray(at,at+n),z);z+=n}at+=n}
if(at!==68279||z!==knownOld)throw Error('old mark parity');
const rawOld=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n');const oldText=fitRows.map(r=>JSON.parse(rawOld[r.i]).text.normalize('NFC')).join('\0'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const support=[],data=[],sha=s=>crypto.createHash('sha256').update(s).digest();
function spans(ts){let j=0,a=[];for(const t of ts){if(t.trim())a.push([j,j+t.length,t]);j+=t.length}return a}
for(const held of authors){
 const tr=rows.filter(r=>r.author!==held),he=rows.filter(r=>r.author===held),trRoots=new Set(tr.map(r=>r.root)),heRoots=new Set(he.map(r=>r.root));if([...heRoots].some(x=>trRoots.has(x)))throw Error('root leak');
 const trText=oldText+'\0'+tr.map(r=>r.text.normalize('NFC')).join('\0');let oov=0;
 for(const r of he)for(const[,,t]of spans(r.shortTokens))if(t.length>=7&&thai.test(t)&&!trText.includes(t.normalize('NFC')))oov++;
 const recs=[],classes=[0,0],marks=[0,0];
 for(const r of tr){
  const pos=new Map(r.trustedPositions.map(v=>[v.offset,v]));if(pos.size!==r.trustedPositions.length)throw Error('duplicate trusted');
  const ends=new Set,inside=new Set;
  for(const[a,b,t]of spans(r.shortTokens))if(t.length>=7&&thai.test(t)){ends.add(a);ends.add(b);for(let i=a+1;i<b;i++)inside.add(i)}
  let n=0;
  for(const run of runs(r.text))if(run.thai)for(const{t,f}of features(run.text)){const k=run.start+t,v=pos.get(k);if(!v)continue;if(f.length<41||v.L>v.S)throw Error('feature or label');const m=+(v.S?ends.has(k):inside.has(k));recs.push({id:r.id,offset:k,feat:[v.S,v.L,...f.slice(0,41)],y:v.S,m});classes[v.S]++;marks[v.S]+=m;n++}
  if(n!==pos.size)throw Error('trusted replay');
 }
 recs.sort((a,b)=>Buffer.compare(sha('T454:'+a.id),sha('T454:'+b.id))||a.offset-b.offset);
 // no scoring or model inference in readiness
 support.push({held,heldRows:he.length,heldRoots:heRoots.size,longOOV:oov,fitRows:tr.length,fitRoots:trRoots.size,newTrusted:recs.length,classes,marks});
 data.push({held,recs});
}
const pass=support.reduce((n,v)=>n+v.longOOV,0)>=30&&support.every(v=>v.heldRows>=24&&v.heldRoots>=12&&v.longOOV>=8&&v.newTrusted>=3000&&v.classes.every(n=>n>=500));
fs.writeFileSync('readiness-aggregate.json',JSON.stringify({scope:'strict T453 synthetic leave-author-out; no held scoring',support,pass},null,2)+'\n',{flag:'wx'});console.log({support,pass});if(!pass)process.exit(3);
const pool=Array.from({length:4},()=>[]);for(let i=0;i<knownOld;i++)pool[2*oldY[i]+oldMark[i]].push(i);if(pool.some(a=>!a.length))throw Error('matched pool');
for(const {held,recs} of data){
 const n=knownOld+recs.length,matA=new Uint32Array(n*43),matR=new Uint32Array(n*43),target=new Float32Array(n),weights=new Float32Array(n),mass=[0,0],counts=[0,0];matA.set(old);matR.set(old);target.set(oldY);weights.set(oldW);
 for(const r of recs){mass[r.y]+=1+.5*r.m;counts[r.y]++}
 let diff=0;
 for(let j=0;j<recs.length;j++){
  const r=recs[j],i=knownOld+j,sp=pool[2*r.y+r.m],u=Number(sha('T454-repeat:'+held+':'+r.id+':'+r.offset).readBigUInt64BE(0)%BigInt(sp.length)),k=sp[u];
  if(oldY[k]!==r.y||oldMark[k]!==r.m)throw Error('match');
  matA.set(r.feat,i*43);matR.set(old.subarray(k*43,(k+1)*43),i*43);target[i]=r.y;weights[i]=(1+.5*r.m)*counts[r.y]/mass[r.y];
  diff+=+(!matA.subarray(i*43,(i+1)*43).every((v,j)=>v===matR[i*43+j]));
 }
 if(diff<recs.length*.5||!old.every((v,k)=>v===matA[k]&&v===matR[k])||!oldW.every((v,k)=>v===weights[k]))throw Error('nontriviality');
 for(const [name,v]of Object.entries({A:matA,R:matR,hard:target,weight:weights}))fs.writeFileSync('fold'+held+'-'+name+'-private.'+(['A','R'].includes(name)?'u32':'f32'),Buffer.from(v.buffer),{flag:'wx'});
 support.find(r=>r.held===held).differentRows=diff;
}
fs.writeFileSync('matched-aggregate.json',JSON.stringify({support,exactOldPrefix:true,matchedClassMarkOrderAndFloat32Weights:true},null,2)+'\n',{flag:'wx'});
