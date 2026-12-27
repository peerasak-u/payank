import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const lib=await import(pathToFileURL(resolve(process.argv[2])).href);
const {candidates,THAI_SPELLING,ATTACHED_MARK,LEADING}=lib;
const read=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const convert=x=>({text:x.text??x.syllables.replaceAll('|',''),golds:[Array.isArray(x.syllables)?x.syllables:x.syllables.split('|'),...(x.alternatives??[]).map(t=>t.split('|'))]});
const historic=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60'].flatMap(n=>read(n).map(convert));
const recent=read('round5-shipping-200').map(convert);
const news=JSON.parse(fs.readFileSync(process.argv[3])).map(convert);
const coreText=["กัด|ฟัน","ประ|ชา|ชน","ฝาก|ไว้|หน้า|บ้าน","ไม่|ต้อง|โทร|ก่อน|ส่ง","เบอร์|โทร|สำ|รอง","ถ้า|ไม่|อยู่|ฝาก|ร้าน","ประ|เทศ|ไทย","เกลือ","จันทร์","ขอน|แก่น","ที่|อยู่|จัด|ส่ง","ร้าน|ข้าง|บ้าน","ของ|มา|ถึง|วัน|ไหน|ครับ","บ้าน|อยู่|ตรง|ข้าม|ร้าน|ขาย|ยา","วัน|ไหน|มา|ส่ง|โทร|ก่อน|นะ","อุณ|ห|ภูมิ","ลุ้น|อุณ|ห|ภูมิ|ลด|ฮวบ","ภูมิ|ใจ","ภู|มิ|ศาสตร์","ญาติ","ธาตุ","อ|นุ|มัติ","หมา|ดุ","มา|ดิ","ดู|สิ","สา|ธุ"];
const core=coreText.map(t=>convert({syllables:t})).concat(read('tuning-chat').map(convert));
const implicit=c=>c.rule.startsWith('สระแฝง');
const PAIR=/^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย|ทร|[จซศส]ร)$/u;
const cons=x=>/[ก-ฮ]/u.test(x??'');
const primary=x=>/^[กดบงนมยวรล]$/u.test(x??'');
const unusual=x=>/^[ขฆฎฏฐฑฒณถธผฝฟภศษฬญ]$/u.test(x??'');
const mark=x=>/[ะ-ฺๅ็-๎]/u.test(x??'');
const dim=19;
const featureNames=['pairedExplicit','stealMarkedPair','stealUnmarkedPair','doubleCoda','implicitOpen','implicitClosed','rareCoda','rareImplicitCoda','implicitClosedAfterVowelPrimaryOnset','implicitClosedAfterVowelRareCoda','implicitClosedAfterVowelRareOnset','explicitPrimaryCodaBeforeBareThenMarked','explicitPrimaryCodaBeforeNonPair','implicitClosedRareOnset','pairedShortOpen','pairedRequiredCoda','pairedMarkedVowel','stealPairWithWrittenVowel','doubleCodaAfterO'];
function mask(text,i,c){
 let f=0;const set=(k,v)=>{if(v)f|=1<<k};
 const imp=implicit(c),closed=!!c.coda,normal=closed&&!c.silent,one=normal&&c.coda.length===1;
 const n=c.end,a=text[n],b=text[n+1],d=text[n+2],prev=text[i-1];
 const steal=one&&PAIR.test(c.coda+(a??''));
 const beforeNonPair=cons(a)&&cons(b)&&!PAIR.test(a+b);
 const implicitClosed=c.rule==='สระแฝง-ปิด';
 set(0,c.onset.length===2&&!imp);
 set(1,steal&&mark(b));
 set(2,steal&&!mark(b));
 set(3,normal&&c.coda.length===2);
 set(4,c.rule==='สระแฝง-เปิด');
 set(5,implicitClosed);
 set(6,one&&unusual(c.coda));
 set(7,implicitClosed&&one&&unusual(c.coda));
 set(8,implicitClosed&&mark(prev)&&primary(c.onset));
 set(9,implicitClosed&&mark(prev)&&unusual(c.coda)&&primary(c.onset));
 set(10,implicitClosed&&mark(prev)&&/^[งญณฬ]$/u.test(c.onset));
 set(11,!imp&&one&&primary(c.coda)&&beforeNonPair&&mark(d));
 set(12,!imp&&one&&primary(c.coda)&&beforeNonPair);
 set(13,implicitClosed&&/^[งญณฬ]$/u.test(c.onset));
 set(14,!imp&&c.onset.length===2&&/^(อะ|เอะ|แอะ|โอะ|เอาะ|เออะ)$/u.test(c.rule));
 set(15,!imp&&c.onset.length===2&&c.rule.endsWith("-ปิด"));
 set(16,!imp&&c.onset.length===2&&/[ัิีึืุู็]/u.test(text[i+(LEADING.test(text[i]??"")?3:2)]??""));
 set(17,steal&&/[ะัิีึืุู็]/u.test(b??""));
 set(18,normal&&c.coda.length===2&&c.rule==="ออ");
 return f;
}
function fallback(t,i){let e=i+1;if(LEADING.test(t[i]??'')&&cons(t[e]))e++;while(e<t.length&&ATTACHED_MARK.test(t[e]??''))e++;return e}
const masks=new Map([[0,0]]);
function maskId(m){if(!masks.has(m))masks.set(m,masks.size);return masks.get(m)}
function prep(r){const golds=r.golds.map(tokens=>{let p=0;const b=new Uint8Array(r.text.length+1);for(const t of tokens){p+=t.length;if(p<r.text.length&&THAI_SPELLING.test(r.text[p-1])&&THAI_SPELLING.test(r.text[p]))b[p]=1}return b});
 const runs=[];let p=0;
 while(p<r.text.length){let end=p+1,th=THAI_SPELLING.test(r.text[p]);while(end<r.text.length&&THAI_SPELLING.test(r.text[end])===th)end++;
 if(th){const text=r.text.slice(p,end),n=text.length;const edges=Array.from({length:n},(_,i)=>candidates(text,i).map(c=>({end:c.end,base:2*c.score-13,mask:maskId(mask(text,i,c))})));
 runs.push({offset:p,n,edges,falls:Array.from({length:n},(_,i)=>fallback(text,i)),score:new Float64Array(n+1),next:new Int32Array(n)});
 }p=end}return {golds,runs,pred:new Uint8Array(r.text.length+1),text:r.text};
}
const sets=[historic,recent,news].map(v=>v.map(prep)),coreRows=core.map(prep);
const maskList=[...masks.keys()];
function predict(r,w){r.pred.fill(0);
 for(const run of r.runs){const {n,edges,falls,score,next,offset}=run;score[n]=0;
 for(let i=n-1;i>=0;i--){score[i]=-48+score[falls[i]];next[i]=falls[i];
 for(const c of edges[i]){const v=c.base+w[c.mask]+score[c.end];if(v>score[i]||(v===score[i]&&c.end<next[i])){score[i]=v;next[i]=c.end}}}
 for(let i=0;i<n;){i=next[i];if(i<n)r.pred[i+offset]=1}
 }return r.pred}
function weights(v){return Int16Array.from(maskList,m=>{let s=0;for(let k=0;k<dim;k++)if(m&(1<<k))s+=v[k];return s})}
function metrics(rows,w){let tp=0,fp=0,fn=0,exact=0;for(const r of rows){const pred=predict(r,w);let best=null;for(const gold of r.golds){let t=0,p=0,n=0;for(let i=0;i<gold.length;i++){if(pred[i]&&gold[i])t++;else if(pred[i])p++;else if(gold[i])n++}if(best===null||p+n<best.fp+best.fn)best={tp:t,fp:p,fn:n}}tp+=best.tp;fp+=best.fp;fn+=best.fn;if(best.fp+best.fn===0)exact++}
 return {n:rows.length,exact,tp,fp,fn,f1:2*tp/(2*tp+fp+fn)}}
const zero=Array(dim).fill(0),b=sets.map(s=>metrics(s,weights(zero))),bCore=metrics(coreRows,weights(zero));console.log('BASE',JSON.stringify({sets:b,core:bCore,features:featureNames,masks:masks.size}));
const seen=new Map();
function evaluate(v){const key=v.join(',');if(seen.has(key))return seen.get(key);
 const w=weights(v),core=metrics(coreRows,w);if(core.exact!==bCore.exact){const v2={v:[...v],score:-100*(bCore.exact-core.exact),core};seen.set(key,v2);return v2}
 const m=sets.map(s=>metrics(s,w));const vals=m.map(x=>100*x.f1+3*x.exact/x.n);
 // Recent shipping is the primary target, with constraints protecting known behavior.
 const score=vals[0]*.35+vals[1]*.5+vals[2]*.15 - .025*v.filter(x=>x!==0).length-.003*v.reduce((s,x)=>s+Math.abs(x),0)
  -Math.max(0,b[0].exact-m[0].exact)*.08-Math.max(0,b[2].exact-m[2].exact)*.06-Math.max(0,b[0].f1-m[0].f1)*40;
 const out={v:[...v],m,core,score};seen.set(key,out);return out;
}
const grids=[
 [-2,0,1,2,3,4],[-8,-6,-4,-2,0,1],[-4,-2,0,2],[-8,-6,-4,-2,0,2],
 [-2,0,1,2,3,4],[-4,-2,-1,0,1,2],[ -4,-2,0,2],[-6,-4,-2,0,2],
 [-4,-2,0,2],[-6,-4,-2,0,2],[-6,-4,-2,0,2],[0,1,2,3,4,6],[ -2,0,1,2,3,4],[-4,-2,0,2],
 [0,1,2,3,4,6],[0,1,2,3,4,6],[0,1,2,3,4,6],[-8,-6,-4,-2,0],[-16,-14,-12,-10,-8,-6,-4,0]
];
let seed=713;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let best=evaluate(zero);
for(let restart=0;restart<64;restart++){
 let v=restart===0?[1,0,0,0,0,0,0,-2,2,0,0,0,1,-4,0,0,0,0,0]:restart%3===0?best.v.map((x,i)=>rnd()<.3?grids[i][Math.floor(rnd()*grids[i].length)]:x):grids.map(g=>g[Math.floor(rnd()*g.length)]);
 let prev=evaluate(v);
 for(let round=0;round<6;round++){let changed=false;const order=Array.from({length:dim},(_,i)=>i);for(let i=dim-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 for(const i of order){const cand=grids[i].map(x=>evaluate(v.map((z,k)=>k===i?x:z))).sort((a,b)=>b.score-a.score);if(cand[0].score>prev.score+1e-8){prev=cand[0];v=prev.v.slice();changed=true}}
 if(!changed)break;
 }
 if(prev.score>best.score){best=prev;console.log('BEST',JSON.stringify(best))}
}
const rank=[...seen.values()].filter(x=>x.m).sort((a,b)=>b.score-a.score);const result={features:featureNames,scale:2,sets:['historical636','round5-shipping200','round5-news200'],baseline:b,core:bCore,evaluated:seen.size,best,top:rank.slice(0,80)};console.log('FINAL',JSON.stringify({evaluated:seen.size,best}));
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');
