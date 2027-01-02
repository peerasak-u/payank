import fs from'node:fs';import crypto from'node:crypto';import{oracle}from'./dp.mjs';
import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const P='../rebuild/',R='../T399-expected-word-ratio/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),F=fs.readFileSync(P+'folds-private.u8'),raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4);
const replay=JSON.parse(fs.readFileSync(R+'replay-aggregate.json')),sha=b=>crypto.createHash('sha256').update(b).digest();
for(const q of replay.models){const f=R+'replay-f'+q.fold+'-s'+q.seed;if(sha(fs.readFileSync(f+'-state-private.bin')).toString('hex')!==q.stateSHA256)throw Error('state hash');for(const e of [0,1,2,4])for(const s of ['bin','json'])if(!fs.readFileSync(f+'-ep'+e+'.'+s).equals(fs.readFileSync('../T341-combined-natural-nested/new-f'+q.fold+'-s'+q.seed+'-ep'+e+'.'+s)))throw Error('replay mismatch')}
if(M.length!==43*324916||F.length!==324916||rows.length!==10698)throw Error('matrix count');
const cert=roots.map(r=>sha('T402-cert:'+String(r))[0]%5===0),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const foldMap=[0,1,2].map(k=>{const m=new Int32Array(F.length).fill(-1);let n=0;for(let i=0;i<F.length;i++)if(F[i]!==k)m[i]=n++;return m});
const pool=[0,1,2].map(()=>({idx:[],data:[],records:[],fitRoots:new Set(),certRoots:new Set(),certRows:0,maskExcluded:0,dotExcluded:0,runCount:0,impossibleGold:0,wordGold:0,shortGold:0,cutGold:0}));
function cuts(tokens){let at=0,s=new Set([0]);for(const t of tokens){at+=t.length;s.add(at)}return s}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push({a:at,b:at+t.length,t,key:at+':'+(at+t.length)});at+=t.length}return a}
function metrics(tokens,g,short,long,gc){let p=spans(tokens),s=new Set(p.map(v=>v.key)),c=cuts(tokens);return [g.filter(x=>s.has(x.key)).length,p.length,g.length,short.filter(x=>s.has(x.key)).length,short.length,gc.filter(x=>!c.has(x)).length,long.filter(x=>s.has(x.key)).length,long.length]}
let global=0,checks=0;
for(let row=0;row<rows.length;row++){
 const r=rows[row],k=RF[row],start=global;if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row');
 const S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),rs=runs(r.text),rr=[];
 for(const run of rs)if(run.thai){const fList=[];for(const{t,f}of features(run.text)){const at=run.start+t;if(mask.has(at))continue;if(F[global]!==k||M[43*global]!==+S.has(at)||M[43*global+1]!==+L.has(at))throw Error('label fold parity');for(let j=0;j<41;j++)if(M[43*global+2+j]!==f[j])throw Error('feature parity');fList.push({t,at,f,index:global,y:+S.has(at)});global++;checks++}rr.push({...run,fList})}
 if(global-start!==RN[row])throw Error('row positions');
 for(let f=0;f<3;f++)if(f!==k){if(mask.size)pool[f].maskExcluded++;else if(/[.ฯ]/u.test(r.text))pool[f].dotExcluded++}
 if(mask.size||/[.ฯ]/u.test(r.text))continue;
 const g=spans(r.tokens),gs=g.filter(v=>v.t.length<=3),gl=g.filter(v=>v.t.length>=7&&thai.test(v.t)),gc=[...S].filter(x=>x>0&&x<r.text.length),endGold=new Map(g.map(v=>[v.b,v]));let feasibleThai=0,allThaiGold=0;
 for(const x of rr){
  const at=[x.start,...x.fList.map(v=>v.at),x.end],pos=new Map(at.map((a,j)=>[a,j]));
  x.nodes=at.map((b,j)=>{const v=endGold.get(b),a=v&&pos.has(v.a)&&v.a<b?pos.get(v.a):-1;if(j&&a>=0)feasibleThai++;return {at:b,pred:j?a:-1,sh:+(a>=0&&v.t.length<=3),y:+(j>0&&j<at.length-1&&S.has(b)),global:j>0&&j<at.length-1?x.fList[j-1].index:-1}});
  allThaiGold+=g.filter(v=>x.start<=v.a&&v.b<=x.end).length;
 }
 for(let f=0;f<3;f++)if(f!==k){
  const q=pool[f];if(cert[row]){q.certRows++;q.certRoots.add(roots[row]);continue}
  const off=q.idx.length;q.fitRoots.add(roots[row]);q.runCount+=rr.length;q.impossibleGold+=allThaiGold-feasibleThai;q.wordGold+=g.length;q.shortGold+=gs.length;q.cutGold+=gc.length;
  for(let i=start;i<global;i++){const j=foldMap[f][i];if(j<0)throw Error('outer leak');q.idx.push(j)}
  const local=rr.map(x=>({...x,nodes:x.nodes.map(n=>({...n,gap:n.global<0?0xffffffff:off+n.global-start}))}));
  for(const run of local){q.data.push(run.nodes.length);for(const n of run.nodes.slice(1))q.data.push(n.gap,n.pred<0?0xffffffff:n.pred,n.sh,n.y)}
  q.records.push({row,text:r.text,rs,rr:local,g,gs,gl,gc});
 }
}
if(global!==324916||checks!==324916)throw Error('full matrix replay');
const out=[],results=[];
for(let f=0;f<3;f++){
 const q=pool[f];if([...q.fitRoots].some(r=>q.certRoots.has(r)))throw Error('cert leak');fs.writeFileSync('f'+f+'-idx-private.u32',Buffer.from(new Uint32Array(q.idx).buffer));fs.writeFileSync('f'+f+'-runs-private.u32',Buffer.from(new Uint32Array(q.data).buffer));
 out.push({fold:f,fitRows:q.records.length,fitRoots:q.fitRoots.size,certRows:q.certRows,certRoots:q.certRoots.size,maskExcluded:q.maskExcluded,dotExcluded:q.dotExcluded,fitPositions:q.idx.length,ThaiRuns:q.runCount,ThaiImpossibleGold:q.impossibleGold,goldWords:q.wordGold,goldShort:q.shortGold,goldCuts:q.cutGold});
 for(const seed of [6101,7103]){
  const stem=R+'replay-f'+f+'-s'+seed+'-ep4',b=fs.readFileSync(stem+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),c=JSON.parse(fs.readFileSync(stem+'.json'));c.threshold=-.3;const model=createModel(c,w);let base=Array(8).fill(0),checked=0,tokenChecks=0;
  const predictions=[];
  for(const rec of q.records){
   const p=model.tokenize(rec.text),assembled=[],runZ=[];let ri=0;
   for(const run of rec.rs){if(!run.thai){assembled.push(...model.tokenize(run.text));continue}
    const rr=rec.rr[ri++],z=model.boundary(run.text);if(z.filter(Number.isFinite).length!==rr.fList.length)throw Error('native legal count parity');
    const margins=[0];let a=0;for(const {t,f}of rr.fList){let sum=0;for(let j=0;j<31;j++)sum+=w[f[j]];const want=Math.fround(sum*c.scale+c.bias);if(z[t]!==want)throw Error('native rounding parity');const m=z[t]+.3;margins.push(m);if(z[t]>c.threshold){assembled.push(run.text.slice(a,t));a=t}checked++}
    margins.push(0);assembled.push(run.text.slice(a));runZ.push(margins)
   }
   if(JSON.stringify(p)!==JSON.stringify(assembled)||p.join('')!==rec.text)throw Error('native graph decomposition parity');tokenChecks++;
   const m=metrics(p,rec.g,rec.gs,rec.gl,rec.gc);for(let j=0;j<8;j++)base[j]+=m[j];predictions.push({p,runZ});
  }
  const num=2*base[0],den=base[1]+base[2];if(base[2]!==q.wordGold)throw Error('gold count');
  fs.writeFileSync('f'+f+'-s'+seed+'-f0-private.txt',num+' '+den+'\n');
  for(const prot of [0,1]){
   const arr=new Uint8Array(q.idx.length),m=Array(8).fill(0);let internal=0,recover=0,recoverRoots=new Set(),miss=0,missRec=0,missRoots=new Set(),steps=0;
   for(let j=0;j<q.records.length;j++){
    const rec=q.records[j],p=predictions[j].p,bc=cuts(p),chosen=new Set(bc);let rr=0;
    for(const run of rec.rr){const y=oracle(run.nodes,num,den,prot);for(let n=1;n<y.length-1;n++){const a=run.nodes[n].at,gap=run.nodes[n].gap;arr[gap]=y[n];if(y[n])chosen.add(a);else chosen.delete(a);}rr++;steps+=run.nodes.length-1}
    const cc=[...chosen].sort((a,b)=>a-b),toks=cc.slice(1).map((b,i)=>rec.text.slice(cc[i],b)),cs=cuts(toks),ss=new Set(spans(toks).map(v=>v.key));if(toks.join('')!==rec.text||toks.some(t=>!t))throw Error('oracle roundtrip');
    const x=metrics(toks,rec.g,rec.gs,rec.gl,rec.gc);for(let z=0;z<8;z++)m[z]+=x[z];
    for(const v of rec.gl)if([...bc].some(c=>v.a<c&&c<v.b)){internal++;if(ss.has(v.key)){recover++;recoverRoots.add(roots[rec.row])}}
    for(const v of rec.gc)if(!bc.has(v)){miss++;if(cs.has(v)){missRec++;missRoots.add(roots[rec.row])}}
   }
   fs.writeFileSync('f'+f+'-s'+seed+'-'+(prot?'protected':'plain')+'-oracle-private.u8',arr);
   const W=c=>200*c[0]/(c[1]+c[2]),S=c=>100*c[3]/c[4],gate={word:W(m)-W(base)>=.30,short:S(m)>=S(base),miss:m[5]<=base[5],longRecovery:recover/internal>=.10,missRecovery:missRec/miss>=.05,longRoots:recoverRoots.size>=20,missRoots:missRoots.size>=20};
   results.push({fold:f,seed,arm:prot?'protected':'plain',f0:num/den,native:base,oracle:m,wordDeltaPP:W(m)-W(base),shortDeltaPP:S(m)-S(base),missDelta:m[5]-base[5],internallySplitLong:internal,recoveredLong:recover,recoveredLongRoots:recoverRoots.size,missed:miss,recoveredMissed:missRec,recoveredMissedRoots:missRoots.size,dpNodes:steps,nativeScoresExact:checked,nativeTokensExact:tokenChecks,gate,pass:Object.values(gate).every(Boolean)})
  }
 }
}
const result={scope:'Exact native deployment rounding and legal graph decomposition on strict dot-free auxiliary fit roots ONLY, no cert/outer score. Legal unrestricted O(n) deterministic oracle reach, long not OOV. Exact T399 state and T341 bytes reverified; no fitting.',positionsChecked:checks,folds:out,pools:results,allProtectedOraclePass:results.filter(r=>r.arm==='protected').every(r=>r.pass)};
fs.writeFileSync('oracle-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(results.map(r=>[r.fold,r.seed,r.arm,r.wordDeltaPP,r.shortDeltaPP,r.missDelta,r.pass]));console.log('allProtectedOraclePass',result.allProtectedOraclePass);
