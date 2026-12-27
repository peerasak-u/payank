/** Learn sparse syllable-pair priors against frozen R7 unigram scores.
 * Uses a structured perceptron against grammar-valid alternatives; only
 * training and development sets are consumed during selection.
 */
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {spellingPrior} from '../dist/lexicon.js';
import {candidates,THAI_SPELLING,ATTACHED_MARK,LEADING,INITIAL_PAIR} from '../dist/phonology.js';
const local=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const directory=process.argv[2];
const external=n=>JSON.parse(fs.readFileSync(directory+'/'+n+'.json'));
const primary=x=>/^[กดบงนมยวรล]$/u.test(x??'');
function bScore(t,c){
 const imp=c.rule.startsWith('สระแฝง');let s=!imp&&c.onset.length===2?.5:0;
 if(c.rule==='สระแฝง-ปิด'){if(/^[งญณฬ]$/u.test(c.onset))s--;if(!c.silent&&/^[ขฆฎฏฐฑฒณถธผฝฟภศษฬญ]$/u.test(c.coda??''))s--}
 if(!c.coda||c.coda.length!==1||c.silent)return s;
 const a=t[c.end]??'',b=t[c.end+1]??'';
 if(INITIAL_PAIR.test(c.coda+a)&&/[ะัิีึืุู็]/u.test(b))s--;
 if(!imp&&primary(c.coda)&&/[ก-ฮ]/u.test(a)&&/[ก-ฮ]/u.test(b)&&!INITIAL_PAIR.test(a+b))s+=.5;
 return s;
}
const vocab=new Map(),names=[];
function id(k){if(!vocab.has(k)){vocab.set(k,names.length);names.push(k)}return vocab.get(k)}
const dataNames=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60','round5-shipping-200'];
function prep(r){
 const parts=Array.isArray(r.syllables)?r.syllables:r.syllables.split('|'),text=r.text??parts.join('');
 const boundaries=new Set();let at=0;for(const p of parts){at+=p.length;boundaries.add(at)}
 const runs=[];for(let start=0;start<text.length;){let end=start+1,thai=THAI_SPELLING.test(text[start]);while(end<text.length&&THAI_SPELLING.test(text[end])===thai)end++;
 if(thai){const t=text.slice(start,end),n=t.length,edges=[],gold=[];
 for(let i=0;i<n;i++){let f=i+1;if(LEADING.test(t[i])&&/[ก-ฮ]/u.test(t[f]??''))f++;while(f<n&&ATTACHED_MARK.test(t[f]))f++;
 const cs=new Map();
 for(const c of candidates(t,i)){const spelling=t.slice(i,c.end),b=2*(c.score-6.5+bScore(t,c)+spellingPrior(spelling)),prev=cs.get(c.end);if(!prev||b>prev.b)cs.set(c.end,{end:c.end,b,id:id(spelling)});}
 edges.push([{end:f,b:-48,id:-1},...cs.values()]);}
 let valid=true,p=0;const targets=[...boundaries].filter(x=>x>start&&x<end).map(x=>x-start).concat(n);
 for(const target of targets){let c=edges[p].filter(c=>c.end===target&&c.id>=0).sort((a,b)=>b.b-a.b)[0];if(!c){valid=false;break}gold.push(c.id);p=target}
 runs.push({n,edges,targets,gold,valid,best:Array(n+1)})}
 start=end}
 return {runs}
}
const coreText=["กัด|ฟัน","ประ|ชา|ชน","ฝาก|ไว้|หน้า|บ้าน","ไม่|ต้อง|โทร|ก่อน|ส่ง","เบอร์|โทร|สำ|รอง","ถ้า|ไม่|อยู่|ฝาก|ร้าน","ประ|เทศ|ไทย","เกลือ","จันทร์","ขอน|แก่น","ที่|อยู่|จัด|ส่ง","ร้าน|ข้าง|บ้าน","ของ|มา|ถึง|วัน|ไหน|ครับ","บ้าน|อยู่|ตรง|ข้าม|ร้าน|ขาย|ยา","วัน|ไหน|มา|ส่ง|โทร|ก่อน|นะ","หน้า|กล่อง","ข้อ|ความ","หรือ|เปล่า","อุณ|ห|ภูมิ","ลุ้น|อุณ|ห|ภูมิ|ลด|ฮวบ","ภูมิ|ใจ","ภู|มิ|ศาสตร์","ญาติ","ธาตุ","อ|นุ|มัติ","หมา|ดุ","มา|ดิ","ดู|สิ","สา|ธุ","มี|ประ|ตู|กระ|จก","ตี|กลับ","มี|กลิ่น","ถุง|ข|นม","ข้าง|ห้อง|ส|มุด","จาก|ถ|นน","มี|คน","อุณ|ห|ภูมิ|ลด|ฮวบ","รอ|รถ","ถ้า|รถ","เหตุ","ดู|นก","สา|มารถ","สา|มารถ|วาง|ไว้|ที่|หน้า|ประ|ตู|ได้|เลย|จ้า","ไม่|สา|มารถ|รับ|ของ","สา|มารถ|ส่ง|ได้","รถ|สา|มารถ|เข้า|ได้","สา|มารถ|โทร|หา|ได้","ไม่|สา|มารถ|มา|รับ|ได้","สา|มารถ|รับ|ที่|หน้า|ร้าน","สา|มารถ|ฝาก|กับ|ยาม","มี|รถ|มา|รับ","รอ|รถ|ส่ง|ของ","ประ|ชา|คม"];
const core=coreText.map(s=>prep({syllables:s})).concat(local('tuning-chat').map(prep));
const historic=[...dataNames,'round6-sealed-100'].flatMap(n=>local(n)).map(prep);
const shipDev=['round7-shipping-100','round7-reserve-80'].flatMap(n=>local(n)).map(prep);
const news=external('train').map(prep),dev=external('dev').map(prep);
// No fresh holdout is opened by training.
const dim=names.length;
function better(a,v,b,score){return v>score||(v===score&&a.end<b.end)}
function decode(run,w){const {n,edges,best}=run;
 for(let i=n-1;i>=0;i--){let winner=null,max=-Infinity;
  for(const c of edges[i]){let next=best[c.end],future=c.end===n?0:next.s;
   const m=c.id>=0?w[c.id]:null;
   if(m&&m.size&&c.end<n){future=-Infinity;for(const d of edges[c.end]){const v=d.s+(d.id>=0?(m.get(d.id)??0):0);if(v>future||(v===future&&d.end<next.end)){future=v;next=d}}}
   c.s=c.b+future;c.follow=next;
   if(!winner||better(c,c.s,winner,max)){winner=c;max=c.s}
  }best[i]=winner;
 }
 let ends=[],ids=[];for(let c=best[0];c;c=c.follow){ids.push(c.id);ends.push(c.end);if(c.end===n)break}return {ends,ids}
}
function metrics(rows,w){let exact=0,tp=0,fp=0,fn=0;for(const r of rows){let err=0;for(const run of r.runs){const a=decode(run,w).ends;let t=a.filter(p=>run.targets.includes(p)).length-1;tp+=t;fp+=a.length-1-t;fn+=run.targets.length-1-t;err+=a.length+run.targets.length-2*(t+1)}exact+=err===0}return {n:rows.length,exact,f1:2*tp/(2*tp+fp+fn)}}
const weights=()=>Array.from({length:dim},()=>new Map()),w=weights(),zero=weights(),sum=weights();
const pairs=(ids,f)=>{for(let i=1;i<ids.length;i++)if(ids[i-1]>=0&&ids[i]>=0)f(ids[i-1],ids[i])};
const trainRows=[...news,...historic,...historic,...historic,...Array.from({length:12},()=>core).flat()].flatMap(r=>r.runs).filter(r=>r.valid);
const counts=weights(),updates=weights();
function inc(m,a,b,v){m[a].set(b,(m[a].get(b)??0)+v)}
for(const run of trainRows)pairs(run.gold,(a,b)=>inc(counts,a,b,1));
const baseline=[historic,shipDev,dev].map(s=>metrics(s,zero));console.log('R7',JSON.stringify({baseline,core:metrics(core,zero),runs:trainRows.length,vocab:dim,coreReachable:core.every(r=>r.runs.every(x=>x.valid))}));
let random=87;function rand(){random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296}
const results=[];
function sweep(epoch){
 const ranked=[];for(let a=0;a<dim;a++)for(const [b,v] of sum[a]){const x=v/epoch;const count=counts[a].get(b)??0,nu=updates[a].get(b)??0;if(Math.abs(x)>.15&&(count>=2||nu>=3))ranked.push({a,b,x,rank:Math.abs(x)*Math.sqrt(Math.max(1,count,nu/2))})}
 ranked.sort((a,b)=>b.rank-a.rank||a.a-b.a||a.b-b.b);
 for(const limit of [32,64,96,128,256,512])for(const scale of [.5,1,1.5,2,3,4,6,8]){
  const q=weights(),table={};let entries=0;
  for(const {a,b,x} of ranked.slice(0,limit)){const v=Math.max(-20,Math.min(20,Math.round(x*scale)));if(v){q[a].set(b,v);(table[names[a]]??={})[names[b]]=v;entries++}}
  const guard=metrics(core,q);if(guard.exact!==core.length)continue;
  const m=[historic,shipDev,dev].map(s=>metrics(s,q));const bytes=gzipSync(JSON.stringify(table)).length;
  const score=m.reduce((s,x,i)=>s+(100*x.f1+3*x.exact/x.n)*[.30,.50,.20][i],0)-bytes/11000-Math.max(0,baseline[1].exact-m[1].exact)*.12-Math.max(0,baseline[2].exact-m[2].exact)*.03;
  results.push({epoch,limit,scale,metrics:m,guard,bytes,entries,score,table});
 }
}
for(let e=1;e<=12;e++){
 for(let i=trainRows.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[trainRows[i],trainRows[j]]=[trainRows[j],trainRows[i]]}
 for(const r of trainRows){const p=decode(r,w);if(p.ends.length===r.targets.length&&p.ends.every((t,i)=>t===r.targets[i]))continue;
  pairs(r.gold,(a,b)=>{w[a].set(b,Math.min(24,(w[a].get(b)??0)+.5));inc(updates,a,b,1)});
  pairs(p.ids,(a,b)=>{w[a].set(b,Math.max(-24,(w[a].get(b)??0)-.5));inc(updates,a,b,1)});
 }
 for(let a=0;a<dim;a++)for(const [b,v] of w[a]){inc(sum,a,b,v);w[a].set(b,v*.98)}
 if([1,2,4,8,12].includes(e)){sweep(e);const best=results.slice().sort((a,b)=>b.score-a.score)[0];console.log('epoch',e,best?JSON.stringify({...best,table:undefined}):'no guarded candidate')}
}
results.sort((a,b)=>b.score-a.score);const best=results[0];if(!best)throw Error('no guarded candidate');
fs.writeFileSync(process.argv[3],JSON.stringify({baseline,core:core.length,configurations:5*6*8,passingCore:results.length,best,ranking:results.map(({table,...r})=>r)},null,2)+'\n');
if(process.argv[4])fs.writeFileSync(process.argv[4], '/** Learned signed adjacent-spelling priors in half-points; grammar edges only. */\nexport const pairWeights: Readonly<Record<string, Readonly<Record<string, number>>>> = '+JSON.stringify(best.table)+';\n');
console.log('FINAL',JSON.stringify({...best,table:undefined}));
