import fs from 'node:fs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel as original} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
import {createModel as adapter} from './runtime-adapter.mjs';
const fr=Math.fround, J=p=>JSON.parse(fs.readFileSync(p)), f32=p=>{let b=fs.readFileSync(p);return new Float32Array(b.buffer,b.byteOffset,b.length/4)},u32=p=>{let b=fs.readFileSync(p);return new Uint32Array(b.buffer,b.byteOffset,b.length/4)};
const ready=J('readiness-aggregate.json'), matrix=J('matrix-aggregate.json');if(!ready.pass||!matrix.exact||fs.existsSync('counts-private.json'))throw Error('scope or already scored');
const ids=J('rows-private.json'), raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'), arms=['C4','C16','F4','F16','P16'], seeds=[6101,7103], thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function spans(ts){let n=0,a=[];for(const t of ts){if(t.trim())a.push([n+':'+(n+t.length),t]);n+=t.length}return a}
function cuts(ts){let n=0,a=new Set;for(const t of ts){n+=t.length;a.add(n)}a.delete(n);return a}
const rows=ids.map(x=>{let r=JSON.parse(raw[x.i]),gc=cuts(r.tokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),g=spans(r.tokens),ctx=new Map;for(const run of runs(r.text))if(run.thai){const f=[...features(run.text)].map(({t,f})=>({t,f:f.slice(0,31),y:gc.has(run.start+t)?1:0,known:!mask.has(run.start+t)}));ctx.set(run.start,{text:run.text,f});}if(x.strict===!!mask.size)throw Error('strict mismatch');return {...x,text:r.text,g,gc,ctx,short:g.filter(([_,t])=>t.length<=3),oov:[]};});
const f32v=fr(.2581988897471611), zero=new Int8Array(1<<20), H=(1<<20)-1,P=(1<<22)-1;
function pairId(a,b,i,j){let z=(a^Math.imul(b+1,2654435769)^Math.imul(i*31+j+1,668265261))>>>0;z=Math.imul(z^(z>>>16),2146121005)>>>0;z=Math.imul(z^(z>>>15),2221713035)>>>0;return(z^(z>>>16))&P}
function floatMargin(f,u,v,bias){let a=0,b=0;for(let i=0;i<31;i++)a=fr(a+u[f[i]&H]);if(v)for(let i=0;i<31;i++)for(let j=i+1;j<31;j++)b=fr(b+v[pairId(f[i],f[j],i,j)]);return fr(fr(a+fr(f32v*b))+bias)}
const logLoss=(z,y)=>Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
const result={}, rootCounts={}, checks={qMargins:0,qTokenIdentity:0,floatFixtures:0,floatMaxAbs:0,tokens:0,legal:0};
const zeros=()=>Array(16).fill(0), K={wtp:0,wpred:1,wgold:2,btp:3,bpred:4,bgold:5,ovtp:6,ovgold:7,stp:8,sgold:9,extra:10,miss:11,gapCorrect:12,gapN:13,gapBCE:14,rowN:15};
function add(a,b){for(let k=0;k<a.length;k++)a[k]+=b[k]}
for(let fold=0;fold<3;fold++){
 const train=rows.filter(r=>r.fold!==fold).map(r=>r.text.normalize('NFC')).join('\0'),cache=new Map();let oo=0;
 for(const r of rows){r.oov=[];if(r.fold!==fold||!r.strict)continue;r.oov=r.g.filter(([_,t])=>{if(t.length<7||!thai.test(t))return false;const n=t.normalize('NFC');if(!cache.has(n))cache.set(n,!train.includes(n));return cache.get(n)});oo+=r.oov.length}if(oo!==ready.support[fold].longOOV)throw Error('OOV receipt');
 const fitM=u32('fold'+fold+'-matrix-private.u32');
 for(const seed of seeds)for(const arm of arms){
  const ep=arm.endsWith('16')?16:4, tag=arm[0]+'-f'+fold+'-s'+seed+'-ep'+ep, cfg=J(tag+'.json');let q=null, u=null,v=null,base=null;
  if(arm[0]==='C'){let b=fs.readFileSync(tag+'.bin');if(b.length!==H+1+8)throw Error('QAT len');const lev=new Int8Array(b.buffer,b.byteOffset,8);q=Int8Array.from(b.subarray(8),i=>lev[i]);cfg.threshold=-.3;base=original(cfg,q);}
  else{u=f32(tag+'-linear-private.f32');v=cfg.pair?f32(tag+'-pair-private.f32'):null;if(u.length!==H+1||(v&&v.length!==P+1)||cfg.updates!==matrix.support[fold].fitPositions*ep)throw Error('teacher config');const fixture=f32(tag+'-fixture-private.f32'),bias=fr(cfg.bias);for(let i=0;i<fixture.length;i++){const f=fitM.subarray(i*43+2,i*43+33),z=floatMargin(f,u,v,bias),d=Math.abs(z-fixture[i]);checks.floatFixtures++;checks.floatMaxAbs=Math.max(checks.floatMaxAbs,d);if(d>1e-6)throw Error('float fixture '+d);}}
  let row=null, gstats=null, seen=null; const model=adapter(q?cfg:{scale:1,bias:0,threshold:-.3},q||zero,(z,start,text)=>{
   const c=row.ctx.get(start);if(!c||c.text!==text||seen.has(start))throw Error('run geometry');seen.add(start);if(z.filter(Number.isFinite).length!==c.f.length)throw Error('legal count');let out=q?z:new Float32Array(z.length).fill(-Infinity);
   for(const {t,f,y,known} of c.f){if(!Number.isFinite(z[t]))throw Error('nonfinite base at legal');let m;if(q){let s=0;for(let i=0;i<31;i++)s+=q[f[i]&H];m=fr(s*cfg.scale+cfg.bias);if(m!==z[t])throw Error('QAT arithmetic');checks.qMargins++;}else m=out[t]=floatMargin(f,u,v,fr(cfg.bias));if(!Number.isFinite(m))throw Error('nonfinite');checks.legal++;if(known){gstats[K.gapCorrect]+=+((m>-.3)===(y===1));gstats[K.gapN]++;gstats[K.gapBCE]+=logLoss(m,y);}}
   return out;
  });
  let tr=zeros(),he=zeros();for(const r of rows){row=r;gstats=zeros();seen=new Set;const tok=model.tokenize(r.text);if(tok.join('')!==r.text||seen.size!==r.ctx.size)throw Error('roundtrip');checks.tokens++;if(q&&checks.qTokenIdentity<256&&JSON.stringify(tok)!==JSON.stringify(base.tokenize(r.text)))throw Error('adapter identity');else if(q&&checks.qTokenIdentity<256)checks.qTokenIdentity++;
   if(r.strict){const p=spans(tok),ps=new Set(p.map(z=>z[0])),pc=cuts(tok),b=[r.g.filter(([a])=>ps.has(a)).length,ps.size,r.g.length,[...pc].filter(x=>r.gc.has(x)).length,pc.size,r.gc.size,r.oov.filter(([a])=>ps.has(a)).length,r.oov.length,r.short.filter(([a])=>ps.has(a)).length,r.short.length,[...pc].filter(x=>!r.gc.has(x)).length,[...r.gc].filter(x=>!pc.has(x)).length];for(let i=0;i<b.length;i++)gstats[i]=b[i];gstats[K.rowN]=1}
   if(r.fold===fold){add(he,gstats);const rootKey=String(r.root), rr=rootCounts[rootKey]??={}, sk=String(seed),rseed=rr[sk]??={};const a=rseed[arm]??=zeros();add(a,gstats);}else add(tr,gstats);
  }
  if(he[K.rowN]!==ready.support[fold].strict||he[K.ovgold]!==ready.support[fold].longOOV)throw Error('held support');result[fold+':'+seed+':'+arm]={fit:tr,held:he};console.log('finished',fold,seed,arm,checks.tokens);
 }
}
fs.writeFileSync('counts-private.json',JSON.stringify({result,rootCounts,checks,K})+'\n',{flag:'wx'});
fs.writeFileSync('parity-aggregate.json',JSON.stringify(checks,null,2)+'\n',{flag:'wx'});
