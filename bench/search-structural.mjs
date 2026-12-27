// Development-only calibration, does not open round3-holdout-100 or external proxy.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
if(!process.argv[2])throw Error("Pass baseline dist/phonology.js (commit 452cd5f)");
const { candidates,THAI_SPELLING,ATTACHED_MARK,LEADING }=await import(pathToFileURL(resolve(process.argv[2])).href);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const old=read("./fixtures.json").map(x=>({text:x.syllables.replaceAll("|",""),golds:[x.syllables,...(x.alternatives??[])].map(t=>t.split("|"))}));
const chats=read("./tuning-chat.json").concat(read("./heldout-chat.json")).map(x=>({...x,golds:[x.syllables]}));
const shipping=read("./shipping-chat-270.json").concat(read("./shipping-full-30.json")).map(x=>({...x,golds:[x.syllables]}));
const dim=17;
const implicit=c=>c.rule.startsWith("สระแฝง");
const composite=c=>/^(เอีย|เอือ|เออะ|เอาะ|อัว|เอะ-ปิด|แอะ-ปิด)/u.test(c.rule);
function fallback(t,i){let e=i+1;if(LEADING.test(t[i]??"")&&/[ก-ฮ]/u.test(t[e]??""))e++;while(e<t.length&&ATTACHED_MARK.test(t[e]??""))e++;return e}
function prep(r){
 const golds=r.golds.map(tokens=>{let p=0;const b=new Uint8Array(r.text.length+1);for(const t of tokens){p+=t.length;if(p<r.text.length&&THAI_SPELLING.test(r.text[p-1])&&THAI_SPELLING.test(r.text[p]))b[p]=1;}return b});
 const runs=[];let p=0;
 while(p<r.text.length){let end=p+1,th=THAI_SPELLING.test(r.text[p]);while(end<r.text.length&&THAI_SPELLING.test(r.text[end])===th)end++;
 if(th){const text=r.text.slice(p,end);const cs=Array.from({length:text.length},(_,i)=>candidates(text,i));
 const pairStart=cs.map(x=>x.some(c=>c.onset.length===2&&!implicit(c))),explicitStart=cs.map(x=>x.some(c=>!implicit(c))),implicitClosed=cs.map(x=>x.some(c=>c.rule==="สระแฝง-ปิด"&&c.onset.length===1));
 const edges=cs.map((arr,i)=>arr.map(c=>{const at=c.end-c.coda?.length;const steal=c.coda&&!c.silent;return {end:c.end,base:c.score-5,feat:[-1,+(c.onset.length===2&&!implicit(c)),+(c.onset.length===2&&implicit(c)),+(!!c.coda&&!implicit(c)),+(c.rule==="สระแฝง-เปิด"),+(c.rule==="สระแฝง-ปิด"),+(c.coda?.length===2),+(steal&&pairStart[at]||false),+(steal&&explicitStart[at]||false),+composite(c),+(c.onset.length===2&&/^[หอ]/u.test(c.onset)),+(steal&&!implicit(c)&&implicitClosed[at]||false),+(!!c.coda&&!implicit(c)&&!!c.tone),+(c.onset.length===2&&!implicit(c)&&/[ลว]$/u.test(c.onset)),+(c.onset.length===2&&!implicit(c)&&/ร$/u.test(c.onset)),+(!!c.coda&&c.rule==="อา"),+(steal&&pairStart[at]&&!!c.tone||false)]}}));
 runs.push({offset:p,n:text.length,edges,falls:Array.from({length:text.length},(_,i)=>fallback(text,i)),score:new Float64Array(text.length+1),next:new Int32Array(text.length),pred:new Uint8Array(text.length+1)});
 }p=end;}return {golds,runs,pred:new Uint8Array(r.text.length+1)};
}
const sets=[old,chats,shipping].map(x=>x.map(prep));
const coreLines=[
"กัด|ฟัน","ประ|ชา|ชน","ฝาก|ไว้|หน้า|บ้าน","ไม่|ต้อง|โทร|ก่อน|ส่ง","เบอร์|โทร|สำ|รอง","ถ้า|ไม่|อยู่|ฝาก|ร้าน","ประ|เทศ|ไทย","เกลือ","จันทร์","ขอน|แก่น","ที่|อยู่|จัด|ส่ง","ร้าน|ข้าง|บ้าน","ของ|มา|ถึง|วัน|ไหน|ครับ","บ้าน|อยู่|ตรง|ข้าม|ร้าน|ขาย|ยา","วัน|ไหน|มา|ส่ง|โทร|ก่อน|นะ"
];
const mustPass=coreLines.map(line=>prep({text:line.replaceAll("|",""),golds:[line.split("|")]})).concat(chats.slice(0,34).map(prep));
function predict(r,w){r.pred.fill(0);for(const run of r.runs){
 const {n,edges,falls,score,next,offset}=run;score[n]=0;
 for(let i=n-1;i>=0;i--){score[i]=-24+score[falls[i]];next[i]=falls[i];
 for(const c of edges[i]){let v=c.base+score[c.end];for(let k=0;k<dim;k++)v+=w[k]*c.feat[k];if(v>score[i]||(v===score[i]&&c.end<next[i])){score[i]=v;next[i]=c.end;}}}
 for(let i=0;i<n;){i=next[i];if(i<n)r.pred[i+offset]=1;}
 }return r.pred;}
function metrics(rows,w){let tp=0,fp=0,fn=0,exact=0;for(const r of rows){const pred=predict(r,w);let best=null;for(const gold of r.golds){let t=0,p=0,n=0;for(let i=0;i<gold.length;i++){if(pred[i]&&gold[i])t++;else if(pred[i])p++;else if(gold[i])n++}if(best===null||p+n<best.fp+best.fn)best={tp:t,fp:p,fn:n};}tp+=best.tp;fp+=best.fp;fn+=best.fn;if(best.fp+best.fn===0)exact++;}
return {n:rows.length,exact,tp,fp,fn,f1:2*tp/(2*tp+fp+fn)};}
const base=Array(dim).fill(0),b=sets.map(s=>metrics(s,base));console.log("BASE",JSON.stringify(b));
let seen=new Map;
function evaluate(w){const key=w.join(",");if(seen.has(key))return seen.get(key);
 const m=sets.map(s=>metrics(s,w));
 // Prioritize shipping span accuracy; protect older general/ambiguity development cases.
 const c=m.map(x=>x.f1*100+2*x.exact/x.n);
 const complexity=w.filter(x=>x!==0).length;
 const core=metrics(mustPass,w);
 const score=c[0]*.23+c[1]*.17+c[2]*.60 - .025*complexity - .004*w.reduce((s,x)=>s+Math.abs(x),0) - Math.max(0,b[0].f1-m[0].f1)*30 - 100*(core.n-core.exact) - 5*Math.max(0,b[0].exact-m[0].exact);
 const out={w:[...w],m,core,score};seen.set(key,out);return out;}
const grids=[
 [-2,-1.5,-1,-.5,0,.5,1,1.5,2,2.5,3],
 [-1,0,.5,1,1.5,2,3,4],[-3,-2,-1,0,1,2],
 [-2,-1,0,1,2],[-2,-1,0,1,2],[-3,-2,-1,0,1,2],
 [-5,-3,-2,-1,0,1],[-5,-3,-2,-1,0,1],[-3,-2,-1,0,1],[-1,0,1,2,3,4],[-2,-1,0,1,2,3,4],[-3,-2,-1,0,1,2],[-3,-2,-1,0,1,2],[-1,0,1,2,3],[-2,-1,0,1,2],[-2,-1,0,1,2],[-3,-2,-1,0,1]
];
let seed=42;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let best=evaluate(base);
for(let restart=0;restart<120;restart++){
 let w=restart===0?base.slice():restart===1?[1.5,0,1,0,0,-3,0,0,0,0,0,0,0,0,0,0,0]:restart%3===0?best.w.map((x,i)=>rnd()<.4?grids[i][Math.floor(rnd()*grids[i].length)]:x):grids.map(g=>g[Math.floor(rnd()*g.length)]);
 let prev=evaluate(w);
 for(let round=0;round<8;round++){let changed=false;const order=Array.from({length:dim},(_,i)=>i).sort(()=>rnd()-.5);
 for(const i of order){const choices=grids[i].map(v=>evaluate(w.map((x,k)=>k===i?v:x))).sort((a,b)=>b.score-a.score);if(choices[0].score>prev.score+1e-8){prev=choices[0];w=prev.w.slice();changed=true;}}
 if(!changed)break;
 }if(prev.score>best.score){best=prev;console.log("BEST",JSON.stringify(best));}
}
console.log("evaluated",seen.size);
const rank=[...seen.values()].sort((a,b)=>b.score-a.score);console.log("TOP",JSON.stringify(rank.slice(0,8)));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({baseline:b,best,top:rank.slice(0,50),evaluated:seen.size},null,2));
