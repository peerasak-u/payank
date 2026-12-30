/*
 * Two-pass Thai word segmentation. First pass (frozen V2) sees local
 * character & syllable cues. Second pass notices whole predicted word
 * anchors in both directions. Low confidence spans stay undecided between
 * them; a learned residual score considers surrounding grammatical cues.
 * No external tokenizer or complete dictionary at inference.
 */
import {hash,runs,legal,featuresScore,boundaryLogits,spanFeatures} from './base/runtime.mjs';
import {tokenizeOther} from './base/v1-runtime.mjs';
export {hash,runs,legal,featuresScore};
const role=new Map;
for(const [r,words] of Object.entries({
 PRON:'ผม ฉัน เรา เขา เธอ คุณ ท่าน หนู มัน ตัวเอง ใคร อะไร',
 TITLE:'นาย นาง นางสาว คุณ ดร ศาสตราจารย์ อาจารย์ ครู หมอ ท่าน พี่ น้อง',
 SUBJ:'เด็ก นักเรียน ผู้จัดการ ลูกค้า เจ้าหน้าที่ พนักงาน คน ผู้ป่วย นักวิจัย ช่าง อาจารย์ พ่อ แม่',
 AUX:'จะ ต้อง ควร อาจ อยาก กำลัง เคย เพิ่ง ยัง สามารถ ได้ แล้ว อยู่ ให้ มา ไป ไว้',
 NEG:'ไม่ มิ ห้าม อย่า',
 VERB:'เป็น คือ มี ทำ ใช้ กิน ดื่ม ซื้อ ขาย ส่ง รับ อ่าน เขียน บอก ถาม รอ วาง เก็บ เปิด ปิด หา เห็น พบ รู้ เข้า ออก เดิน วิ่ง ช่วย เชิญ ติดต่อ ได้รับ เลือก ตรวจ ตรวจสอบ จัด ทดลอง เรียก นัด แจ้ง ฝาก มอบหมาย นำ แก้ไข เตรียม ถือ วัด เกิด ขึ้น ลง พูด ฟัง ชอบ ดู แสดง พัฒนา เปลี่ยน',
 ADP:'กับ ของ จาก ที่ ใน บน ตาม โดย เพื่อ ถึง ใต้ หน้า หลัง ข้าง ระหว่าง ภายใน ใกล้ เหนือ',
 CONJ:'และ หรือ แต่ เพราะ ถ้า เมื่อ จึง ก็ แม้ ว่า เนื่องจาก หาก ดังนั้น',
 DET:'นี้ นั้น โน้น ดังกล่าว ทุก แต่ละ ทั้ง หลาย บาง เท่าไร อื่น อีก',
 PREFIX:'การ ความ ผู้ นัก ชาว',
 CLASS:'คน อัน ชิ้น ตัว ใบ เล่ม ครั้ง บาท วัน ปี เครื่อง กล่อง ขวด รุ่น ชนิด',
 ADV:'แล้ว ก่อน ต่อไป ทันที วันนี้ เมื่อวาน พรุ่งนี้ มาก น้อย เสมอ อีกครั้ง ภายหลัง',
 ADJ:'ดี แย่ ใหม่ เก่า ใหญ่ เล็ก เร็ว ช้า สูง ต่ำ แพง ถูก ร้อน เย็น สวย หอม ใส ขาว หวาน กลม ยาว สั้น',
 POLITE:'ครับ ค่ะ คะ นะ จ้า จ้ะ เถอะ'
}))for(const w of words.split(' ')){if(!role.has(w))role.set(w,[]);role.get(w).push(r)}
function roleHints(word){return role.get(word)||['UNK']}
function bin(x){return Math.max(-8,Math.min(8,Math.floor(x*2)))}
function dist(x){return x<0?'x':x<=2?String(x):x<=5?'3-5':x<=10?'6-10':x<=18?'11-18':x<=32?'19-32':'33+'}
function len(x){return x<=2?String(x):x<=4?'3-4':x<=7?'5-7':x<=12?'8-12':'13+'}
function getShape(s){return s.replace(/[ก-ฮ]/gu,'C').replace(/[เแโใไ]/gu,'L').replace(/[ะาำิีึืุูั]/gu,'V').replace(/[่้๊๋์็]/gu,'M')}
export function prepare(s,base,stats,mode='both'){
 const {p,z,fs}=boundaryLogits(s,base,stats),n=s.length;
 const pred=[0];for(let i=1;i<n;i++)if(z[i]>0)pred.push(i);pred.push(n);
 const words=[],inside=new Array(n+1),left=new Array(n+1),right=new Array(n+1);
 // A complete high-confidence candidate: reliable outer cuts and no
 // plausible inner cut. Roles are *hints*, not context-resolved POS tags.
 for(let k=1;k<pred.length;k++){
  const a=pred[k-1],b=pred[k],w=s.slice(a,b);let max=-8;
  for(let i=a+1;i<b;i++)max=Math.max(max,z[i]);
  const conf=Math.min(a===0?8:z[a],b===n?8:z[b],-max);
  const roles=roleHints(w),known=roles[0]!=='UNK';
  const anchor=(conf>=.5||known&&conf>=-.15)&&b-a<=18;
  words.push({a,b,w,conf,roles,known,anchor,sy:p.at[b-1].idx-p.at[a].idx+1});
  for(let i=a+1;i<b;i++)inside[i]=words.at(-1)
 }
 const anchors=words.filter(w=>w.anchor);
 let k=0,last=null;for(let i=0;i<=n;i++){while(k<anchors.length&&anchors[k].b<=i)last=anchors[k++];left[i]=last}
 k=anchors.length-1;last=null;for(let i=n;i>=0;i--){while(k>=0&&anchors[k].a>=i)last=anchors[k--];right[i]=last}
 const ends=new Set(p.ends);const cuts=new Int32Array(n+1);
 for(let i=1;i<=n;i++)cuts[i]=cuts[i-1]+(z[i]>0?1:0);
 const features=[],lLen=[],bLen=[];
 for(let i=1;i<n;i++){
  if(!legal(s,i)){features.push([]);lLen.push(0);bLen.push(0);continue}
  const f=fs[i-1].slice(),add=x=>f.push(hash(x)),A=left[i],B=right[i],w=inside[i];
  // Shared residual features: the identical first-pass logits/character cues.
  add('z'+bin(z[i]));for(let d of [-4,-3,-2,-1,1,2,3,4])if(i+d>0&&i+d<n)add('nz'+d+':'+bin(z[i+d]));
  if(w){add('inConf'+bin(w.conf)+':'+len(w.b-w.a));add('inRole'+w.roles[0]+':'+(i-w.a));}
  add('zSyb'+bin(z[i])+':'+ends.has(i));bLen.push(f.length);
  if(mode!=='none'){
   const L=A?A.roles:['EOS'],ld=A?i-A.b:i;
   add('leftDist'+dist(ld));add('leftConf'+bin(A?.conf??8)+':'+dist(ld));
   if(A){add('leftShape'+getShape(A.w)+':'+dist(ld));if(A.known)add('leftWord'+A.w+':'+dist(ld));}
   const suffix=s.slice(Math.max(0,i-3),i),prefix=s.slice(i,i+3);
   for(const a of L){add('leftRole'+a+':'+dist(ld));add('leftSuffix'+a+':'+suffix);add('leftPrefix'+a+':'+prefix);add('leftZ'+a+':'+bin(z[i])+':'+dist(ld));if(A)add('leftGap'+a+':'+len(i-A.b)+':'+(p.ends.has(i)))}
   lLen.push(f.length);
   if(mode==='both'){
    const R=B?B.roles:['EOS'],rd=B?B.a-i:n-i;
    add('rightDist'+dist(rd));add('rightConf'+bin(B?.conf??8)+':'+dist(rd));
    if(B){add('rightShape'+getShape(B.w)+':'+dist(rd));if(B.known)add('rightWord'+B.w+':'+dist(rd));}
    for(const b of R){add('rightRole'+b+':'+dist(rd));add('rightSuffix'+b+':'+suffix);add('rightPrefix'+b+':'+prefix);add('rightZ'+b+':'+bin(z[i])+':'+dist(rd));}
    // A gap is not greedily committed. Its left/right anchors and the remaining
    // sequence are known before any second-pass boundary is scored.
    const a=A?A.b:0,b=B?B.a:n,g=Math.max(0,b-a),gcuts=cuts[b]-cuts[a];
    if(i>=a&&i<=b){
     add('gapLen'+len(g)+':'+dist(i-a)+':'+dist(b-i));add('gapCuts'+Math.min(gcuts,6)+':'+len(g));add('gapZ'+bin(z[i])+':'+len(g));
     for(const q of L)for(const t of R){add('anchorPair'+q+':'+t+':'+dist(i-a)+':'+dist(b-i));add('anchorPairLen'+q+':'+t+':'+len(g));add('anchorPairCuts'+q+':'+t+':'+Math.min(gcuts,6));}
     if(A?.known&&B?.known)add('bothWords'+A.w+':'+B.w+':'+len(g)+':'+dist(i-a))
    }
   }
  }else lLen.push(f.length);
  features.push(f)
 }
 return {s,p,z,features,bLen,lLen,left,right,words,anchors,ends}
}
export function refine(s,model,stats){
 const q=prepare(s,model.base,stats,model.mode),out=new Float32Array(s.length+1);
 for(let i=1;i<s.length;i++){const f=q.features[i-1];out[i]=legal(s,i)?q.z[i]+featuresScore(f,model.weights)*model.scale-model.threshold:-1e6}
 return {...q,out};
}
export function gapSpanFeatures(q,a,b,stats){
 const f=spanFeatures(q.p,a,b,stats),add=x=>f.push(hash(x)),s=q.s,L=q.left[a],R=q.right[b],w=s.slice(a,b);
 const l=L?L.roles:['EOS'],r=R?R.roles:['EOS'];
 add('GapSpanLen'+len(b-a));add('GapSpanShape'+getShape(w));
 add('GapSpanDistance'+dist(L?a-L.b:a)+':'+dist(R?R.a-b:s.length-b));
 for(const A of l)for(const B of r){add('GapSpanRole'+A+':'+B+':'+len(b-a));add('GapSpanRoleEdges'+A+':'+B+':'+dist(L?a-L.b:a)+':'+dist(R?R.a-b:s.length-b));
  add('GapSpanRoleShape'+A+':'+B+':'+getShape(w))}
 if(L?.known&&R?.known)add('GapSpanWords'+L.w+':'+R.w+':'+len(b-a));
 add('GapSpanEdgeScore'+bin(a===0?8:q.z[a])+':'+bin(b===s.length?8:q.z[b]));
 return f
}
export function gapCandidates(q,prune=-2.5){const c=[0];for(let i=1;i<q.s.length;i++)if(legal(q.s,i)&&(q.ends.has(i)||q.out[i]>=prune))c.push(i);c.push(q.s.length);return c}
export function decode(q,m,stats){
 const c=gapCandidates(q,m.prune),sc=new Float64Array(c.length).fill(-Infinity),back=new Int32Array(c.length).fill(-1);sc[0]=0;
 for(let j=1;j<c.length;j++)for(let i=j-1;i>=0;i--){
  if(c[j]-c[i]>24&&i<j-1)break;
  const edge=j===c.length-1?0:q.out[c[j]]+m.bias;
  const span=featuresScore(gapSpanFeatures(q,c[i],c[j],stats),m.spanWeights)*m.spanScale*m.lambda;
  const v=sc[i]+edge+span;if(v>sc[j]){sc[j]=v;back[j]=i}
 }
 const tok=[];for(let j=c.length-1;j>0;){let i=back[j];if(i<0)throw Error('disconnected');tok.push(q.s.slice(c[i],c[j]));j=i}return tok.reverse()
}
export function tokenize(text,m,stats){
 const out=[];
 for(const r of runs(text)){
  if(!r.thai){out.push(...tokenizeOther(r.text));continue}
  const q=refine(r.text,m,stats);
  if(m.spanWeights){out.push(...decode(q,m,stats));continue}
  let start=0;for(let i=1;i<r.text.length;i++)if(q.out[i]>0){out.push(r.text.slice(start,i));start=i}out.push(r.text.slice(start))
 }
 return out
}
export function segments(text,m,stats){let i=0;return tokenize(text,m,stats).map(text=>{const start=i;i+=text.length;return {text,start,end:i}})}
