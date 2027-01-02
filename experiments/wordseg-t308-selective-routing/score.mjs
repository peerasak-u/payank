import fs from 'node:fs';import {createModel} from './runtime-adapter.mjs';import {candidates,select} from './router-core.mjs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const comp=[0,1,2].map(k=>({raw:rows.filter((_,i)=>fold[i]!==k).map(r=>r.text.normalize('NFC')).join('\0'),cache:new Map()}));const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function novel(k,t){let c=comp[k];t=t.normalize('NFC');if(!c.cache.has(t))c.cache.set(t,!c.raw.includes(t));return c.cache.get(t)}
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
const seeds=[6101,7103],arms=['baseline','router'],groups={},fit=JSON.parse(fs.readFileSync('router-aggregate.json'));
const routed=seeds.map(()=>[0,1,2].map(()=>({candidates:0,selected:0,add:0,remove:0,rowsWithFlip:0})));
let allow=false,rowFlipped=false;
const models=seeds.map((s,seedIndex)=>[0,1,2].map(k=>{let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return arms.map((arm)=>createModel(cfg,w,(base,start,text)=>{if(arm==='baseline'||!allow)return base;const c=current[seedIndex].get(start);if(!c||c.length!==base.length)throw Error('missing aligned context');
 const cc=candidates(base,c,text),selected=select(cc,fit.fit[seedIndex][k].weights),m=routed[seedIndex][k];m.candidates+=cc.length;m.selected+=selected.length;rowFlipped ||= selected.length>0;
 for(const z of selected){base[z.j]=cfg.threshold+z.dir;if(z.dir>0)m.add++;else m.remove++;}return base;
}))}));
const logits=seeds.map(s=>[0,1,2].map(k=>{let b=fs.readFileSync('../T304-novel-architecture/fit'+k+'-s'+s+'-oof-logits-private.f32');if(b.length!==F.length*4)throw Error('wrong count');return new Float32Array(b.buffer,b.byteOffset,b.length/4)}));
let n=0,idx=0,si=0;let current;
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){idx+=RN[i];continue;}
 n++;const k=fold[i],g=spans(r.tokens),long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)&&novel(k,t));const q=groups[root[i]]??=seeds.map(()=>arms.map(()=>[0,0,0,0,0]));
 allow=!/[.ฯ]/u.test(r.text);current=seeds.map(()=>new Map());let base=idx;
 for(const run of runs(r.text)){if(!run.thai)continue;const a=seeds.map(()=>new Float32Array(run.text.length).fill(NaN));for(const {t}of features(run.text)){if(F[idx]!==k)throw Error('bad fold');for(let j=0;j<seeds.length;j++)a[j][t]=logits[j][k][idx];idx++;}
 for(let j=0;j<seeds.length;j++)current[j].set(run.start,a[j]);}
 if(idx-base!==RN[i])throw Error('alignment coverage');
 for(si=0;si<seeds.length;si++)for(let arm=0;arm<arms.length;arm++){
 rowFlipped=false;const tok=models[si][k][arm].tokenize(r.text);if(rowFlipped){if(arm!==1)throw Error('baseline changed');routed[si][k].rowsWithFlip++;}if(tok.join('')!==r.text)throw Error('roundtrip');const ss=spans(tok),set=new Set(ss.map(([a,b])=>a+':'+b)),c=q[si][arm];c[0]+=g.filter(([a,b])=>set.has(a+':'+b)).length;c[1]+=ss.length;c[2]+=g.length;c[3]+=long.filter(([a,b])=>set.has(a+':'+b)).length;c[4]+=long.length;
 }
}
if(idx!==F.length)throw Error('idx');fs.writeFileSync('group-counts-private.json',JSON.stringify({rows:n,groups}));fs.writeFileSync('selection-aggregate.json',JSON.stringify({seeds,routed},null,2)+'\n');console.log('strict rows',n,'clusters',Object.keys(groups).length);
