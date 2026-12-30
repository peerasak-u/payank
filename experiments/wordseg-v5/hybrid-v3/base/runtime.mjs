import {segment as syllables} from './payank/dist/index.js';
import {hash,runs,tokenizeOther,rowFeatures,score} from './v1-runtime.mjs';
export {hash,runs,score};
const MARK=/^[ัิีึืฺุู็่้๊๋์ํ๎]$/u,LEAD=/^[เแโใไ]$/u;
export function legal(s,i){return i===0||i===s.length||(!MARK.test(s[i])&&!LEAD.test(s[i-1]))}
const roles=new Map;
for(const [r,words] of Object.entries({
 pronoun:'ฉัน ผม เรา คุณ เขา เธอ หนู มัน ท่าน',
 modal:'จะ ต้อง ควร อาจ อยาก กำลัง เคย เพิ่ง ยัง',
 neg:'ไม่ มิ',connector:'และ หรือ แต่ เพราะ ถ้า เมื่อ จึง ก็ แม้ ว่า',
 prep:'กับ ของ จาก ที่ ใน บน ตาม โดย เพื่อ ถึง ใต้',
 aspect:'ได้ แล้ว อยู่ ให้ มา ไป ไว้',polite:'ครับ ค่ะ คะ นะ จ้า จ้ะ',
 prefix:'การ ความ ผู้ นัก',verb:'กิน ดื่ม ซื้อ ขาย ส่ง รับ ทำ ใช้ ไป มา มี เป็น คือ ดู อ่าน เขียน บอก ถาม รอ วาง เก็บ เปิด ปิด หา',
 quantity:'หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ ร้อย พัน',
 classifier:'คน อัน ชิ้น ตัว ใบ เล่ม ครั้ง บาท วัน ปี'
}))for(const w of words.split(' ')){if(!roles.has(w))roles.set(w,[]);roles.get(w).push(r)}
function nearbyRoles(s,i,side){const out=new Set;for(let n=1;n<=6;n++){
 const w=side==='l'?s.slice(Math.max(0,i-n),i):s.slice(i,i+n);
 for(const r of roles.get(w)||[])out.add(r);
}return [...out]}
const SIZE=65536,HALF=32768;
export function slots(k,t){let h=hash(t),h2=Math.imul(h^(h>>>16),0x7feb352d);return [k*SIZE+(h&(HALF-1)),k*SIZE+HALF+((h2^(h2>>>15))&(HALF-1))]}
export function lookup(stats,k,t){const [a,b]=slots(k,t);return Math.min(stats[a],stats[b])/10}
function bucket(x){return Math.max(-12,Math.min(12,Math.floor(x)))}
export function info(s,stats){
 const sy=syllables(s,{lexicon:false,context:false}),at=new Array(s.length),ends=new Set([0,s.length]);
 for(let j=0;j<sy.length;j++){const x=sy[j];x.idx=j;for(let i=x.start;i<x.end;i++)at[i]=x;ends.add(x.end);ends.add(x.start)}
 const wordhood=sy.map(x=>{
   if(!stats)return null;const yes=lookup(stats,2,x.text),no=lookup(stats,3,x.text),freq=lookup(stats,0,x.text);
   return [bucket(yes-no),bucket(Math.max(yes,no)),bucket(freq)]
 });
 const cohesion=sy.slice(0,-1).map((x,j)=>{
   if(!stats)return null;const y=sy[j+1],a=lookup(stats,0,x.text),b=lookup(stats,0,y.text),ab=lookup(stats,1,x.text+'|'+y.text);
   return [bucket(ab-a),bucket(ab-b),bucket(ab),bucket(a),bucket(b)]
 });
 const left=Array.from({length:s.length+1},(_,i)=>nearbyRoles(s,i,'l'));
 const right=Array.from({length:s.length+1},(_,i)=>nearbyRoles(s,i,'r'));
 return {s,sy,at,ends,wordhood,cohesion,left,right}
}
export function boundaryFeatures(s,stats){
 const p=info(s,stats),fs=rowFeatures(s,'grammar',null,p.sy),plain=[];
 for(let i=1;i<s.length;i++){
  const f=fs[i-1],add=x=>f.push(hash(x)),a=p.at[i-1],b=p.at[i];
  // Keep every applicable local grammatical cue, not just one label per spelling.
  for(const l of p.left[i])add('mL'+l);
  for(const r of p.right[i])add('mR'+r);
  for(const l of p.left[i])for(const r of p.right[i])add('mP'+l+':'+r);
  if(a!==b){const prev=p.sy[a.idx-1],next=p.sy[b.idx+1];if(prev)add('ctxLA'+prev.text+'|'+b.text);if(next)add('ctxRB'+a.text+'|'+next.text);}
  // Broader left/right context around ambiguity without a word table.
  for(let n of [4,6,8]){if(i>=n)add('farL'+s.slice(i-n,i-2)+'|'+s.slice(i-2,i));if(s.length>=i+n)add('farR'+s.slice(i,i+2)+'|'+s.slice(i+2,i+n))}
  plain.push(f.length);
  if(stats){
   const A=p.wordhood[a.idx],B=p.wordhood[b.idx];
   for(let k=0;k<3;k++){add('statL'+k+':'+A[k]);add('statR'+k+':'+B[k]);}
   add('statstand'+A[0]+':'+B[0]+':'+(a!==b));
   if(a!==b){const c=p.cohesion[a.idx];for(let k=0;k<5;k++)add('coh'+k+':'+c[k]);add('cohPair'+c[0]+':'+c[1]);add('cohStand'+c[0]+':'+A[0]+':'+B[0]);}
   else add('statWithin'+A[0]+':'+(i-a.start)+':'+(a.end-i));
  }
 }
 return {p,fs,plain}
}
export function spanFeatures(p,i,j,stats){
 const s=p.s,f=[],add=x=>f.push(hash(x)),t=s.slice(i,j),a=p.at[i],b=p.at[j-1],n=j-i,ns=b.idx-a.idx+1;
 add('SB');add('len'+Math.min(n,24)+':'+ns);add('syAlign'+(a.start===i)+':'+(b.end===j));add('lexWord'+t);
 for(let k=1;k<=Math.min(4,n);k++){add('head'+k+t.slice(0,k));add('tail'+k+t.slice(-k))}
 add('firstS'+a.text);add('lastS'+b.text);add('syEnds'+a.text+'|'+b.text);
 let l=s.slice(Math.max(0,i-3),i),r=s.slice(j,j+3);
 add('wordL'+l+'|'+t);add('wordR'+t+'|'+r);
 add('edgeL'+l+'|'+t.slice(0,3));add('edgeR'+t.slice(-3)+'|'+r);
 for(const R of p.left[i]){add('sRL'+R+':'+ns);add('sRLw'+R+':'+t)}
 for(const R of p.right[j]){add('sRR'+R+':'+ns);add('sRRw'+R+':'+t)}
 for(const R of roles.get(t)||[]) {add('wordRole'+R);for(const L of p.left[i])add('sRoleL'+L+':'+R);for(const Q of p.right[j])add('sRoleR'+R+':'+Q)}
 if(stats){
   const A=p.wordhood[a.idx],B=p.wordhood[b.idx];add('spanWH'+A[0]+':'+B[0]+':'+ns);add('spanSup'+A[1]+':'+B[1]);
   let min=0,max=-12;for(let k=a.idx;k<b.idx;k++){const c=p.cohesion[k];min=Math.min(min,c[0],c[1]);max=Math.max(max,c[2]);}
   add('spanCoh'+min+':'+ns);add('spanCohFreq'+max+':'+ns);
 }
 return f
}
export function featuresScore(f,w,limit=f.length){let v=0,mask=w.length-1;for(let k=0;k<limit;k++){const h=f[k];v+=(h&0x80000000?-1:1)*w[h&mask]}return v}
export function boundaryLogits(s,m,stat){const x=boundaryFeatures(s,m.useStats?stat:null),z=new Float32Array(s.length+1);
 for(let i=1;i<s.length;i++)z[i]=legal(s,i)?featuresScore(x.fs[i-1],m.weights,m.useStats?x.fs[i-1].length:x.plain[i-1])*m.scale-m.threshold:-1e6;
 return {...x,z}
}
export function candidates(p,z,prune=-2.5){const s=p.s,a=[0];for(let i=1;i<s.length;i++)if(legal(s,i)&&(p.ends.has(i)||z[i]>=prune))a.push(i);a.push(s.length);return a}
export function lattice(s,m,stat,opts={}){
 const x=boundaryLogits(s,m,stat), {p,z}=x,c=candidates(p,z,opts.prune??m.prune??-2.5);
 const scores=new Float64Array(c.length).fill(-Infinity),back=new Int32Array(c.length).fill(-1);scores[0]=0;
 const lambda=opts.lambda??m.lambda??0,bias=opts.bias??m.bias??0;
 for(let j=1;j<c.length;j++)for(let i=j-1;i>=0;i--){
  if(c[j]-c[i]>24&&i<j-1)break;
  const edge=j===c.length-1?0:z[c[j]]+bias;
  const v=lambda?featuresScore(spanFeatures(p,c[i],c[j],m.useStats?stat:null),m.spanWeights)*m.spanScale*lambda:0;
  const next=scores[i]+edge+v;if(next>scores[j]){scores[j]=next;back[j]=i}
 }
 const out=[];for(let j=c.length-1;j>0;){const i=back[j];if(i<0)throw Error('disconnected');out.push(s.slice(c[i],c[j]));j=i}return {tokens:out.reverse(),candidates:c}
}
export function tokenize(text,m,stats){
 const out=[];
 for(const r of runs(text)){
  if(!r.thai){out.push(...tokenizeOther(r.text));continue}
  if(m.spanWeights){out.push(...lattice(r.text,m,stats).tokens);continue}
  const {z}=boundaryLogits(r.text,m,stats);let start=0;
  for(let i=1;i<r.text.length;i++)if(z[i]>0){out.push(r.text.slice(start,i));start=i}
  out.push(r.text.slice(start))
 }return out
}
export function segments(text,m,stats){let end=0;return tokenize(text,m,stats).map(text=>{let start=end;end+=text.length;return {text,start,end}})}
