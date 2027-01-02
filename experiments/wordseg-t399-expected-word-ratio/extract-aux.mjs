import fs from'node:fs';import crypto from'node:crypto';
import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),F=fs.readFileSync(P+'folds-private.u8'),raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4);
if(M.length!==43*324916||F.length!==324916||rows.length!==10698)throw Error('matrix count');
const sha=s=>crypto.createHash('sha256').update(s).digest(),cert=roots.map(r=>sha('T399-cert:'+String(r))[0]%5===0);
const foldMap=[0,1,2].map(k=>{const m=new Int32Array(F.length).fill(-1);let n=0;for(let i=0;i<F.length;i++)if(F[i]!==k)m[i]=n++;return m});
const dummy=createModel({scale:.01432486979788792,bias:0,threshold:-.3},new Int8Array(1<<20));
const pool=[0,1,2].map(()=>({idx:[],spans:[],fixedTP:0,fixedShort:0,fixedPred:0,fixedMiss:0,G:0,Gshort:0,Gcut:0,spanCount:0,impossible:0,fitRows:0,certRows:0,fitRoots:new Set(),certRoots:new Set(),maskExcluded:0,dotExcluded:0}));
function cutset(tokens){let at=0,s=new Set([0]);for(const t of tokens){at+=t.length;s.add(at)}return s}
function goldSpans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push({a:at,b:at+t.length,t,key:at+':'+(at+t.length)});at+=t.length}return a}
let global=0,checks=0;
for(let row=0;row<rows.length;row++){
 const r=rows[row],k=RF[row],start=global;if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row');
 const S=cutset(r.tokens),L=cutset(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 const rs=runs(r.text),legal=new Map(),rr=[];
 for(const run of rs)if(run.thai){let fList=[];
  for(const{t,f}of features(run.text)){const at=run.start+t;if(mask.has(at))continue;
   if(F[global]!==k||M[43*global]!==+S.has(at)||M[43*global+1]!==+L.has(at))throw Error('label fold parity');
   for(let j=0;j<41;j++)if(M[43*global+2+j]!==f[j])throw Error('feature parity');
   legal.set(at,global);fList.push({at,index:global,y:+S.has(at)});global++;checks++;
  }rr.push({...run,fList});
 }
 if(global-start!==RN[row])throw Error('row positions');
 for(let f=0;f<3;f++)if(f!==k){if(mask.size)pool[f].maskExcluded++;else if(/[.ฯ]/u.test(r.text))pool[f].dotExcluded++;}
 if(mask.size||/[.ฯ]/u.test(r.text))continue;
 const g=goldSpans(r.tokens),gmap=new Map(g.map(v=>[v.key,v])),gs=g.filter(v=>v.t.length<=3),fixedCuts=new Set([0,r.text.length]);
 let fixedPred=rr.length,fixedTP=0,fixedShort=0,impossible=0;
 const counted=new Set(),spanList=[];
 for(const x of rs){
  fixedCuts.add(x.start);fixedCuts.add(x.end);
  if(!x.thai){let at=x.start;const toks=dummy.tokenize(x.text);if(toks.join('')!==x.text)throw Error('nonThai deterministic');
   for(const t of toks){const a=at,b=at+=t.length;fixedCuts.add(b);if(!t.trim())continue;fixedPred++;const key=a+':'+b;if(gmap.has(key)){fixedTP++;fixedShort+=+(t.length<=3);counted.add(key)}}
  }
 }
 for(const s of g){
  if(counted.has(s.key))continue;
  const run=rr.find(v=>v.start<=s.a&&s.b<=v.end);
  if(!run){impossible++;continue}
  if(s.a!==run.start&&!legal.has(s.a)||s.b!==run.end&&!legal.has(s.b)){impossible++;continue}
  const refs=[];for(const z of run.fList)if(s.a<=z.at&&z.at<=s.b){
   const y=+(z.at===s.a||z.at===s.b);if(y!==z.y)throw Error('span hard S mismatch');refs.push({i:z.index,y})
  }
  if(!refs.length){fixedTP++;fixedShort+=+(s.t.length<=3);}
  else spanList.push({short:s.t.length<=3,refs});
 }
 if(fixedTP+spanList.length+impossible!==g.length)throw Error('gold accounting');
 const gc=[...S].filter(x=>x>0&&x<r.text.length),fixedMiss=gc.filter(x=>!fixedCuts.has(x)&&!legal.has(x)).length;
 for(let f=0;f<3;f++)if(f!==k){
  const q=pool[f];if(cert[row]){q.certRows++;q.certRoots.add(roots[row]);continue}
  q.fitRows++;q.fitRoots.add(roots[row]);q.fixedTP+=fixedTP;q.fixedShort+=fixedShort;q.fixedPred+=fixedPred;q.fixedMiss+=fixedMiss;q.G+=g.length;q.Gshort+=gs.length;q.Gcut+=gc.length;q.impossible+=impossible;
  const off=q.idx.length;
  for(let i=start;i<global;i++){const j=foldMap[f][i];if(j<0)throw Error('outer leak');q.idx.push(j)}
  for(const s of spanList){q.spans.push(s.refs.length,+s.short);for(const {i,y}of s.refs){if(i<start||i>=global)throw Error('span index');q.spans.push(2*(off+i-start)+y)}q.spanCount++}
 }
}
if(global!==F.length||checks!==324916)throw Error('full feature replay');
const out=[];
for(let f=0;f<3;f++){
 const q=pool[f];if([...q.fitRoots].some(r=>q.certRoots.has(r)))throw Error('cert leak');
 const idx=new Uint32Array(q.idx),spans=new Uint32Array(q.spans);fs.writeFileSync('f'+f+'-idx-private.u32',Buffer.from(idx.buffer));fs.writeFileSync('f'+f+'-spans-private.u32',Buffer.from(spans.buffer));
 const meta=[idx.length,q.spanCount,q.fixedTP,q.fixedShort,q.fixedPred,q.fixedMiss,q.G,q.Gshort,q.Gcut];
 fs.writeFileSync('f'+f+'-meta-private.txt',meta.join(' ')+'\n');
 out.push({outer:f,fitRows:q.fitRows,fitRoots:q.fitRoots.size,certificateRows:q.certRows,certificateRoots:q.certRoots.size,maskExcluded:q.maskExcluded,dotExcluded:q.dotExcluded,fitPositions:idx.length,trainableGoldSpans:q.spanCount,fixedTP:q.fixedTP,fixedShort:q.fixedShort,fixedPred:q.fixedPred,fixedMiss:q.fixedMiss,G:q.G,Gshort:q.Gshort,Gcut:q.Gcut,impossibleGold:q.impossible,allGoldAccounted:q.fixedTP+q.spanCount+q.impossible===q.G});
}
fs.writeFileSync('extract-aggregate.json',JSON.stringify({scope:'Exact full original trusted matrix replay, fit-root strict dot-free aux rows only; all eligible gold spans accounted incl constants/impossible. Cert roots excluded from aux. No score output.',positionsChecked:checks,folds:out},null,2)+'\n');console.log(out);
