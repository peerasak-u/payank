/** Learn signed spelling priors from gold paths, not a word dictionary.
 * Uses a structured perceptron against grammar-valid alternatives; only
 * training and development sets are consumed during selection.
 */
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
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
 const cs=candidates(t,i).map(c=>({end:c.end,b:2*(c.score-6.5+bScore(t,c)),id:id(t.slice(i,c.end)),doubleO:c.rule==='ออ'&&c.coda?.length===2?1:0}));
 edges.push([{end:f,b:-48,id:-1,doubleO:0},...cs]);}
 let valid=true,p=0;const targets=[...boundaries].filter(x=>x>start&&x<end).map(x=>x-start).concat(n);
 for(const target of targets){let c=edges[p].filter(c=>c.end===target&&c.id>=0).sort((a,b)=>b.b-a.b)[0];if(!c){valid=false;break}gold.push(c.id);p=target}
 runs.push({n,edges,targets,gold,valid,s:new Float64Array(n+1),next:new Int32Array(n),choices:new Int32Array(n)})}
 start=end}
 return {runs}
}
const coreText=["กัด|ฟัน","ประ|ชา|ชน","ฝาก|ไว้|หน้า|บ้าน","ไม่|ต้อง|โทร|ก่อน|ส่ง","เบอร์|โทร|สำ|รอง","ถ้า|ไม่|อยู่|ฝาก|ร้าน","ประ|เทศ|ไทย","เกลือ","จันทร์","ขอน|แก่น","ที่|อยู่|จัด|ส่ง","ร้าน|ข้าง|บ้าน","ของ|มา|ถึง|วัน|ไหน|ครับ","บ้าน|อยู่|ตรง|ข้าม|ร้าน|ขาย|ยา","วัน|ไหน|มา|ส่ง|โทร|ก่อน|นะ","หน้า|กล่อง","ข้อ|ความ","หรือ|เปล่า","อุณ|ห|ภูมิ","ลุ้น|อุณ|ห|ภูมิ|ลด|ฮวบ","ภูมิ|ใจ","ภู|มิ|ศาสตร์","ญาติ","ธาตุ","อ|นุ|มัติ","หมา|ดุ","มา|ดิ","ดู|สิ","สา|ธุ","มี|ประ|ตู|กระ|จก","ตี|กลับ","มี|กลิ่น","ถุง|ข|นม","ข้าง|ห้อง|ส|มุด","จาก|ถ|นน","มี|คน","อุณ|ห|ภูมิ|ลด|ฮวบ"];
const core=coreText.map(s=>prep({syllables:s})).concat(local('tuning-chat').map(prep));
const historic=dataNames.flatMap(n=>local(n)).map(prep),news=external('train').map(prep);
const dev=external('dev').map(prep),shipDev=local('round6-sealed-100').map(prep);
// No test set is loaded here.
function decode(run,w,doubleO=0){const {n,edges,s,next,choices}=run;s[n]=0;
 for(let i=n-1;i>=0;i--){s[i]=-Infinity;for(const c of edges[i]){const v=c.b+(c.id>=0?w[c.id]:0)+doubleO*c.doubleO+s[c.end];if(v>s[i]||(v===s[i]&&c.end<next[i])){s[i]=v;next[i]=c.end;choices[i]=c.id}}}
 let ends=[],ids=[];for(let i=0;i<n;){ids.push(choices[i]);i=next[i];ends.push(i)}return {ends,ids}}
function metrics(rows,w,d=0){let exact=0,tp=0,fp=0,fn=0;for(const r of rows){let err=0;for(const run of r.runs){const a=decode(run,w,d).ends;let t=a.filter(p=>run.targets.includes(p)).length-1;tp+=t;fp+=a.length-1-t;fn+=run.targets.length-1-t;err+=a.length+run.targets.length-2*(t+1)}exact+=err===0}return {n:rows.length,exact,f1:2*tp/(2*tp+fp+fn)}}
const empty=new Float64Array(names.length),trainRows=[...news,...historic,...historic,...historic,...core,...core,...core,...core,...core].flatMap(x=>x.runs).filter(x=>x.valid);
console.log('records',historic.length,news.length,dev.length,'runs',trainRows.length,'vocab',names.length);
const b=[metrics(historic,empty),metrics(dev,empty),metrics(shipDev,empty)];const ruleOnly=[0,-2,-4,-6,-8,-12].map(d=>({doubleO:d,metrics:[metrics(historic,empty,d),metrics(dev,empty,d),metrics(shipDev,empty,d)],core:metrics(core,empty,d)}));console.log('baseline',b);
let seed=71;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const candidatesOut=[];let w=new Float64Array(names.length),sum=new Float64Array(names.length);
const counts=new Int32Array(names.length);for(const r of trainRows)for(const i of r.gold)counts[i]++;
function sweep(epoch,weights){
 const ranked=Array.from(weights,(x,i)=>({i,x,rank:Math.abs(x)*Math.sqrt(Math.max(1,counts[i]))})).filter(x=>Math.abs(x.x)>.2&&counts[x.i]>=2).sort((a,b)=>b.rank-a.rank||a.i-b.i);
 for(const limit of [32,48,64,96,128,256,512,1024])for(const scale of [.5,1,1.5,2])for(const d of [0,-2,-4]){
 const q=new Float64Array(names.length);
 for(const {i,x} of ranked.slice(0,limit))q[i]=Math.max(-12,Math.min(12,Math.round(x*scale)));
 if(metrics(core,q,d).exact!==core.length)continue;
 const m=[metrics(historic,q,d),metrics(dev,q,d),metrics(shipDev,q,d)];
 const table=Object.fromEntries(names.map((x,i)=>[x,q[i]]).filter(([_,v])=>v));
 const bytes=gzipSync(JSON.stringify(table)).length;
 const objective=(100*m[0].f1+3*m[0].exact/m[0].n)*.25+(100*m[1].f1+3*m[1].exact/m[1].n)*.25+(100*m[2].f1+3*m[2].exact/m[2].n)*.50 - bytes/14000;
 candidatesOut.push({epoch,limit,scale,doubleO:d,metrics:m,bytes,entries:Object.keys(table).length,objective,table});
 }
}
for(let e=1;e<=8;e++){
 for(let i=trainRows.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[trainRows[i],trainRows[j]]=[trainRows[j],trainRows[i]]}
 for(const r of trainRows){const pred=decode(r,w);if(pred.ends.length===r.targets.length&&pred.ends.every((x,i)=>x===r.targets[i]))continue;
 for(const i of r.gold)w[i]=Math.min(16,w[i]+.5);
 for(const i of pred.ids)if(i>=0)w[i]=Math.max(-16,w[i]-.5)}
 for(let i=0;i<w.length;i++){sum[i]+=w[i];w[i]*=.98}
 if([1,2,4,8].includes(e)){sweep(e,Float64Array.from(sum,x=>x/e));console.log('epoch',e,candidatesOut.slice().sort((a,b)=>b.objective-a.objective)[0].metrics)}
}
candidatesOut.sort((a,b)=>b.objective-a.objective);
const best=candidatesOut[0],summary=candidatesOut.map(({table,...r})=>r);
fs.writeFileSync(process.argv[3],JSON.stringify({baseline:b,ruleOnly,core:core.length,best,ranking:summary},null,2)+'\n');
console.log('best',JSON.stringify({...best,table:undefined}));
if(process.argv[4])fs.writeFileSync(process.argv[4],
  '/** Small learned signed orthographic spelling prior; scores in half-points.\n * Only guides existing grammar candidates. Never inserts or forces a span.\n * Generated by bench/train-lexicon.mjs; see docs/LEXICON-2026-12-27.md.\n */\n'+
  'const weights: Readonly<Record<string, number>> = '+JSON.stringify(best.table)+';\n'+
  'export function spellingPrior(s: string): number { return (weights[s] ?? 0) / 2; }\n');
