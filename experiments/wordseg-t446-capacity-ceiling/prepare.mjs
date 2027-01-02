import fs from 'node:fs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel} from '../T342-seed-soup/runtime-rounded/runtime.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)), P='../rebuild/', R=J(P+'group-roots-private.json'), F=J(P+'row-folds-private.json'),N=J(P+'row-counts-private.json');
const A=J('../T429-literal-view-consistency-design/membership-private.json'), B=J('../T440-signature-density-design/membership-private.json'),bf=new Set(B.fit),fit=A.fit.filter(i=>bf.has(i)).sort((a,b)=>a-b),eligible=new Set(fit), roots=new Set(fit.map(i=>R[i])), old=new Set([...A.diagnostic,...B.diagnostic].map(i=>R[i]));
for(const p of ['T413-bmes-teacher','T414-robust-bmes-teacher','T415-short-anchor-posterior','T416-block-router-teacher','T417-consistent-structured-distill-design']) for(const j of J('../'+p+'/cert-split-private.json'))for(const i of j.cert)old.add(R[i]);
if([...roots].some(r=>old.has(r)))throw Error('prior cert leak');const rfold=new Map;for(const i of fit){if(rfold.has(R[i])&&rfold.get(R[i])!==F[i])throw Error('family split');rfold.set(R[i],F[i]);}
const raw=fs.readFileSync(P+'v13-private.jsonl','utf8').trimEnd().split('\n'), buf=fs.readFileSync(P+'trusted-features-private.u32'), M=new Uint32Array(buf.buffer,buf.byteOffset,buf.length/4), Z=fs.readFileSync(P+'folds-private.u8');
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u, native=createModel({scale:1,bias:0,threshold:-.3},new Int8Array(1<<20)), rows=[], x=[],marks=[],folds=[],start=Array(N.length+1).fill(0);for(let i=0;i<N.length;i++)start[i+1]=start[i]+N[i];if(start.at(-1)!==324916)throw Error('global rows');
function cuts(ts){let n=0,o=new Set;for(const t of ts){n+=t.length;o.add(n)}return o}
let allLegal=0;
for(const i of fit){
 const r=JSON.parse(raw[i]);if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('scope or gold');const mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),s=cuts(r.tokens),l=cuts(r.longTokens),ep=new Set,intr=new Set;
 let off=0;for(const t of r.tokens){const a=off,b=off+=t.length;if(t.length>=7&&thai.test(t)){ep.add(a);ep.add(b);for(let k=a+1;k<b;k++)intr.add(k)}}
 let j=start[i],legal=0;for(const run of runs(r.text))if(run.thai){const z=native.boundary(run.text);let c=0;for(const {t,f} of features(run.text)){c++;legal++;if(!Number.isFinite(z[t]))throw Error('native legal');const at=run.start+t;if(mask.has(at))continue;const y=+s.has(at);if(M[j*43]!==y||M[j*43+1]!==+l.has(at)||Z[j]!==F[i])throw Error('original label');for(let k=0;k<41;k++)if(M[j*43+2+k]!==f[k])throw Error('original feature');x.push(j++);marks.push(+(y?ep.has(at):intr.has(at)));folds.push(F[i]);}if(c!==z.filter(Number.isFinite).length)throw Error('native count');}
 if(j!==start[i+1])throw Error('row position parity');allLegal+=legal;rows.push({i,root:R[i],fold:F[i],strict:!mask.size});
}
const support=[];for(let k=0;k<3;k++){const other=rows.filter(r=>r.fold!==k);const train=other.map(r=>JSON.parse(raw[r.i]).text.normalize('NFC')).join('\0'),test=rows.filter(r=>r.fold===k&&r.strict),cached=new Map;let oov=0,short=0;
 for(const r of test)for(const t of JSON.parse(raw[r.i]).tokens){if(t.trim()&&t.length<=3)short++;if(t.length>=7&&thai.test(t)){const n=t.normalize('NFC');if(!cached.has(n))cached.set(n,!train.includes(n));oov+=+cached.get(n)}}
 const heldRoots=new Set(test.map(r=>r.root)),fitRoots=new Set(other.map(r=>r.root));if([...heldRoots].some(v=>fitRoots.has(v)))throw Error('root leak');
 support.push({held:k,strict:test.length,strictRoots:heldRoots.size,longOOV:oov,short,fitRoots:fitRoots.size,fitRows:other.length});
}
const pass=roots.size>=1000&&x.length>=30000&&support.every(s=>s.strict>=200&&s.strictRoots>=150&&s.longOOV>=50);
const receipt={scope:'intersection of prior train-only FITs, all previous certified roots excluded; source-fold diagnostic only',rows:fit.length,roots:roots.size,known:x.length,legal:allLegal,exactNative41SLOrder:true,support,pass};
fs.writeFileSync('readiness-aggregate.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});console.log(receipt);if(!pass)process.exit(3);
fs.writeFileSync('rows-private.json',JSON.stringify(rows)+'\n',{flag:'wx'});
for(let k=0;k<3;k++){const idx=x.flatMap((j,i)=>folds[i]===k?[]:[i]), mat=new Uint32Array(idx.length*43), y=new Float32Array(idx.length),w=new Float32Array(idx.length),count=[0,0],mass=[0,0];
 for(let n=0;n<idx.length;n++){const i=idx[n],j=x[i];mat.set(M.subarray(j*43,(j+1)*43),n*43);y[n]=M[j*43];count[y[n]]++;mass[y[n]]+=1+.5*marks[i];}
 for(let n=0;n<idx.length;n++)w[n]=(1+.5*marks[idx[n]])*count[y[n]]/mass[y[n]];
 for(const [name,v]of Object.entries({matrix:mat,hard:y,weight:w}))fs.writeFileSync('fold'+k+'-'+name+'-private.'+(name==='matrix'?'u32':'f32'),Buffer.from(v.buffer),{flag:'wx'});
 support[k].fitPositions=idx.length;support[k].classCounts=count;
}
fs.writeFileSync('matrix-aggregate.json',JSON.stringify({support,known:x.length,exact:true},null,2)+'\n',{flag:'wx'});
