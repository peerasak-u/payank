import fs from 'node:fs';
import readline from 'node:readline';
import crypto from 'node:crypto';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {runs,syllableFeatures} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const P='../rebuild/',roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
if(roots.length!==fold.length)throw Error('index alignment');
const oldPaths=['../T413-bmes-teacher','../T414-robust-bmes-teacher','../T415-short-anchor-posterior','../T416-block-router-teacher','../T417-consistent-structured-distill-design'];
let old=new Set(),priorCounts=[],last;
for(const p of oldPaths){const d=JSON.parse(fs.readFileSync(p+'/cert-split-private.json'));let s=new Set();for(const j of d)for(const i of j.cert){if(!Number.isInteger(i)||i<0||i>=roots.length)throw Error('bad cert index');s.add(roots[i]);old.add(roots[i]);}priorCounts.push(s.size);last=d}
const rem=new Set(roots.filter(r=>!old.has(r))),lastFit=new Set(last.flatMap(v=>v.fit.map(i=>roots[i])));
if(rem.size!==2475||lastFit.size!==2475||[...rem].some(x=>!lastFit.has(x)))throw Error('T417 remaining exact parity');
const allRootFold=new Map();for(let i=0;i<roots.length;i++){if(allRootFold.has(roots[i])&&allRootFold.get(roots[i])!==fold[i])throw Error('original fold leak');allRootFold.set(roots[i],fold[i])}
const h=x=>crypto.createHash('sha256').update(x).digest(),held=r=>h('T427-mechanism:'+String(r)).readBigUInt64BE(0)%5n===0n;
const groups=[new Map(),new Map()],parts=[{rows:0,roots:new Set(),candidates:0},{rows:0,roots:new Set(),candidates:0}],fitTexts=[],diag=[];
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const pre=/[เแโใไ]/u,mark=/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u;
function safeSet(s){return new Set([0,s.length,...[...seg.segment(s)].map(x=>x.index)])}
function safe(s,t,e){return e.has(t)&&(t===0||!pre.test(s[t-1]))&&(t===s.length||!mark.test(s[t]))}
const cd=[['K','กขฃคฅฆ'],['T','จฉชซฌฎฏฐฑฒดตถทธศษส'],['P','บปผฝพฟภ'],['N','ญณนรลฬ'],['NG','ง'],['M','ม'],['W','ว'],['Y','ย']];
function shape(s){const a=[];for(const c of s){const u=c.charCodeAt(0);if(u>=0xe01&&u<=0xe2e){const tone='กจฎฏดตบปอ'.includes(c)?'MID':'ขฃฉฐถผฝศษสห'.includes(c)?'HIGH':'LOW';a.push(tone+'-'+(cd.find(x=>x[1].includes(c))?.[0]||'OTHER'))}else a.push(u>=0xe40&&u<=0xe44?'PRE':[0xe30,0xe32,0xe33,0xe45].includes(u)?'AFTER':u===0xe31||(u>=0xe34&&u<=0xe37)||u===0xe47?'UP':u>=0xe38&&u<=0xe3a?'DOWN':u>=0xe48&&u<=0xe4b?'TONE':u===0xe4c?'CANCEL':u===0xe4d?'NASAL':'OTHER')}return s.length+':'+a.join(',')}
function geom(s){return syllableFeatures(s).sy.map(x=>[x.start,x.end])}
function featureAt(s,t){const g=[...features(s)].find(x=>x.t===t);return g?g.f.slice(0,31):null}
let row=-1,skipped=0;
for await (const l of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 row++;if(old.has(roots[row])){skipped++;continue}
 const r=JSON.parse(l),q=held(roots[row])?1:0,a=parts[q];if(r.partition!=='train')throw Error('nontrain');a.rows++;a.roots.add(roots[row]);
 if(q===0)fitTexts.push(r.text.normalize('NFC'));else if(![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){if(r.tokens.join('')!==r.text)throw Error('diag roundtrip');diag.push(r.tokens)}
 if(/[.ฯ]/u.test(r.text))continue;
 for(const run of runs(r.text)){if(!run.thai||!thai.test(run.text))continue;const s=run.text,{sy}=syllableFeatures(s),e=safeSet(s),fmap=new Map([...features(s)].map(x=>[x.t,x.f.slice(0,31)])),g=JSON.stringify(sy.map(x=>[x.start,x.end]));
  for(let k=1;k<sy.length;k++){const x=sy[k-1],y=sy[k],t=y.start;if(x.start<=0||y.end>=s.length||x.end!==t||!safe(s,x.start,e)||!safe(s,t,e)||!safe(s,y.end,e)||!thai.test(x.text)||!thai.test(y.text)||!fmap.has(t))continue;
   const key=shape(x.text)+'|'+shape(y.text)+'|p0',v={root:roots[row],fold:fold[row],row,off:run.start,t,s,g,L:x.text,R:y.text,end:y.end,f:fmap.get(t),keyhash:h('T427-quartet:42701:'+row+':'+run.start+':'+t).toString('hex')};
   let b=groups[q].get(key);if(!b){b=[];groups[q].set(key,b)}b.push(v);a.candidates++;
  }
 }
}
if(row+1!==roots.length||parts[0].roots.size+parts[1].roots.size!==rem.size||[...parts[0].roots].some(r=>parts[1].roots.has(r)))throw Error('root coverage');
const CROSS=new Set([4,7,8,9,10,11,12,13,16,17,18,19,20]),inc=(m,k,v)=>m.set(k,(m.get(k)||0)+v),max=m=>Math.max(0,...m.values());
function compare(a,b){const fa=a.f,fb=b.f;const s12=a.s.slice(0,a.t)+b.R+a.s.slice(a.end),s21=b.s.slice(0,b.t)+a.R+b.s.slice(b.end);
 if(s12.length!==a.s.length||s21.length!==b.s.length||JSON.stringify(geom(s12))!==a.g||JSON.stringify(geom(s21))!==b.g||!safe(s12,a.t,safeSet(s12))||!safe(s21,b.t,safeSet(s21))||!thai.test(s12)||!thai.test(s21))return null;
 const f12=featureAt(s12,a.t),f21=featureAt(s21,b.t);if(!f12||!f21)return null;
 const d=new Map(),non=new Map();let crossBefore=0,allBefore=0;
 for(let k=0;k<31;k++){const slot=new Map();inc(slot,f12[k],1);inc(slot,f21[k],1);inc(slot,fa[k],-1);inc(slot,fb[k],-1);for(const [id,n]of slot){if(!n)continue;inc(d,id,n);allBefore+=Math.abs(n);if(CROSS.has(k))crossBefore+=Math.abs(n);else inc(non,id,n)}}
 let l1=0,cross=0,sum=0;for(const [id,n]of d){sum+=n;l1+=Math.abs(n);if(!non.get(id))cross+=Math.abs(n)}if(sum!==0)throw Error('quartet counts');
 return {l1,cross,crossBefore,allBefore};
}
const stats=[];for(let q=0;q<2;q++){const p=parts[q],r={partition:q?'diagnostic':'FIT',rows:p.rows,roots:p.roots.size,candidates:p.candidates,strata:groups[q].size,attempted:0,odd:0,identityRejected:0,geometry:0,nonzero:0,zero:0,l1:0,cross:0,crossBefore:0,allBefore:0},counts=new Map(),byRoot=new Map(),foldRoots=[new Set(),new Set(),new Set()];
 for(const [key,arr]of groups[q]){arr.sort((a,b)=>a.keyhash.localeCompare(b.keyhash)||a.row-b.row||a.off-b.off||a.t-b.t);r.odd+=arr.length%2;for(let i=1;i<arr.length;i+=2){const a=arr[i-1],b=arr[i];r.attempted++;if(a.root===b.root||a.L===b.L||a.R===b.R){r.identityRejected++;continue}const z=compare(a,b);if(!z)continue;r.geometry++;if(!z.l1){r.zero++;continue}r.nonzero++;for(const k of ['l1','cross','crossBefore','allBefore'])r[k]+=z[k];inc(counts,key,1);for(const x of [a,b]){inc(byRoot,x.root,1);foldRoots[x.fold].add(x.root)}}
 }
 r.geometryRate=r.geometry/Math.max(1,r.attempted);r.crossShare=r.cross/Math.max(1,r.l1);r.slotCrossShare=r.crossBefore/Math.max(1,r.allBefore);r.acceptedRoots=byRoot.size;r.sourceFoldRoots=foldRoots.map(s=>s.size);r.maxRootShare=max(byRoot)/Math.max(1,r.nonzero);r.maxStratumShare=max(counts)/Math.max(1,r.nonzero);
 r.gates={geometry:r.geometryRate>=.30,cross:r.crossShare>=.25,dominance:r.maxRootShare<=.10&&r.maxStratumShare<=.10,support:r.nonzero>=(q?200:1000)&&r.acceptedRoots>=(q?100:500),source:r.sourceFoldRoots.every(n=>n>=(q?1:100))};r.pass=Object.values(r.gates).every(Boolean);stats.push(r);
}
const fit=fitTexts.join('\0'),novel=new Map();let long=0,short=0,goldCuts=0;for(const tokens of diag){goldCuts+=tokens.length-1;for(const t of tokens){if(!t.trim())continue;if(t.length<=3)short++;if(t.length>=7&&thai.test(t)){const n=t.normalize('NFC');if(!novel.has(n))novel.set(n,!fit.includes(n));long+=+novel.get(n);}}}
const b={strictRows:diag.length,oov:long,short,goldCuts,pass:diag.length>=200&&long>=100&&short>0&&goldCuts>0};
const out={scope:'original v13 TRAIN prior-source mechanism readiness only; old cert indices excluded before parse; no fit/score',priorCertRootCounts:priorCounts,oldUnion:old.size,excludedRows:skipped,remainingRoots:rem.size,exactT417FitRootParity:true,partitions:stats,diagnosticLabelSupport:b,pass:stats.every(x=>x.pass)&&b.pass};
fs.writeFileSync('readiness-aggregate.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out));
