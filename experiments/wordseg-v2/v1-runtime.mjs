// Tiny online-compatible word classifier (no runtime dependencies beyond optional Payank).
import {segment as syllables} from './payank/dist/index.js';
const THAI = /^[ก-ฮะ-ฺเ-๎]$/u;
const MARK = /^[ัิีึืฺุู็่้๊๋์ํ๎]$/u;
const LEAD = /^[เแโใไ]$/u;
const roles = new Map();
for (const [role,words] of Object.entries({
 pronoun:'ฉัน ผม เรา คุณ เขา เธอ หนู มัน ท่าน',
 modal:'จะ ต้อง ควร อาจ อยาก กำลัง เคย เพิ่ง ยัง',
 neg:'ไม่ มิ',
 connector:'และ หรือ แต่ เพราะ ถ้า เมื่อ จึง ก็ แม้ ว่า',
 prep:'กับ ของ จาก ที่ ใน บน ตาม โดย เพื่อ ถึง ใต้',
 aspect:'ได้ แล้ว อยู่ ให้ มา ไป ไว้',
 polite:'ครับ ค่ะ คะ นะ จ้า จ้ะ',
 nounprefix:'การ ความ ผู้ นัก',
 verb:'กิน ดื่ม ซื้อ ขาย ส่ง รับ ทำ ใช้ ไป มา มี เป็น คือ ดู อ่าน เขียน บอก ถาม รอ วาง เก็บ เปิด ปิด หา',
 quantity:'หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ ร้อย พัน',
 classifier:'คน อัน ชิ้น ตัว ใบ เล่ม ครั้ง บาท วัน ปี'
})) for(const w of words.split(' ')) roles.set(w,role);
export function hash(s){let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;return x>>>0}
function type(c){if(!c)return '#';if(MARK.test(c))return 'm';if(LEAD.test(c))return 'v';if(/[ะาำ]/u.test(c))return 'a';if(/[ก-ฮ]/u.test(c))return 'c';return 'o'}
function kind(c){return THAI.test(c)?'thai':'other'}
export function runs(text){
 const result=[];let start=0;
 for(let i=1;i<=text.length;i++){if(i===text.length||kind(text[i])!==kind(text[start])){if(i>start)result.push({start,end:i,text:text.slice(start,i),thai:THAI.test(text[start])});start=i}}
 return result;
}
function roleAt(s,i,side){
 let out=[];
 for(let n=1;n<=Math.min(6,side==='l'?i:s.length-i);n++){
  const str=side==='l'?s.slice(i-n,i):s.slice(i,i+n);
  const role=roles.get(str);if(role)out.push(role);
 }return out;
}
export function rowFeatures(s,mode='char',lex=null,precomputed=null){
 const ss=mode==='char'?null:(precomputed||syllables(s,{lexicon:false,context:false}));
 let map=null,starts=null,ends=null;
 if(ss){map=new Array(s.length);starts=new Map();ends=new Map();
 for(const a of ss){for(let j=a.start;j<a.end;j++)map[j]=a;starts.set(a.start,a);ends.set(a.end,a)}}
 const out=[];
 for(let i=1;i<s.length;i++){
  const f=[];const add=x=>f.push(hash(x));
  add('bias');const L=s.slice(0,i),R=s.slice(i);
  for(let n=1;n<=6;n++){if(i>=n)add('l'+n+L.slice(-n));if(R.length>=n)add('r'+n+R.slice(0,n))}
  for(const [l,r] of [[1,1],[1,2],[2,1],[2,2],[3,1],[1,3],[3,2],[2,3],[3,3],[4,2],[2,4]])if(i>=l&&R.length>=r)add('x'+l+':'+r+L.slice(-l)+'|'+R.slice(0,r));
  for(let d=-3;d<=2;d++){let c=s[i+d]||'#';add('p'+d+c);add('t'+d+type(c))}
  add('tp'+type(s[i-1])+type(s[i]));add('t4'+[i-2,i-1,i,i+1].map(x=>type(s[x])).join(''));
  if(i<=3)add('begin'+i+L);if(R.length<=3)add('end'+R.length+R);
  if(ss){
   const a=map[i-1],b=map[i],cut=a!==b;add('sycut'+cut);add('syloc'+(i-a.start)+':'+(a.end-i)+':'+a.kind);
   if(cut){add('sl'+a.text);add('sr'+b.text);add('sx'+a.text+'|'+b.text);const prev=ends.get(a.start),next=starts.get(b.end);if(prev)add('sl2'+prev.text+'|'+a.text);if(next)add('sr2'+b.text+'|'+next.text)}
   else{add('within'+a.text);add('withinpos'+(i-a.start)+a.text)}
   if(a.analysis)add('al'+a.analysis.rule+':'+(i-a.start));
   if(b.analysis)add('ar'+b.analysis.rule+':'+(b.end-i));
  }
  if(mode==='grammar'||mode==='lex'){
   const l=roleAt(s,i,'l'),r=roleAt(s,i,'r');
   for(const x of l)add('roleL'+x);for(const x of r)add('roleR'+x);
   for(const a of l)for(const b of r)add('rolePair'+a+':'+b);
   if(lex){
    for(let n=2;n<=Math.min(12,i);n++){const str=L.slice(-n);if(lex.has(str))add('wordL'+n)}
    for(let n=2;n<=Math.min(12,R.length);n++){const str=R.slice(0,n);if(lex.has(str))add('wordR'+n)}
    for(let a=1;a<=Math.min(6,i);a++)for(let b=1;b<=Math.min(6,R.length);b++)if(lex.has(L.slice(-a)+R.slice(0,b)))add('withinword'+a+':'+b)
   }
  }
  out.push(f);
 }
 return out;
}
export function score(feat,w){let v=0,mask=w.length-1;for(const h of feat)v+=(h&0x80000000?-1:1)*w[h&mask];return v}
export function tokenizeOther(text){return text.match(/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu)||[]}
export function tokenize(text,w,mode='char',threshold=0,lex=null){
 let out=[];
 for(const r of runs(text)){
  if(!r.thai){out.push(...tokenizeOther(r.text));continue}
  const fs=rowFeatures(r.text,mode,lex);let start=0;
  for(let j=0;j<fs.length;j++){let i=j+1;if(!MARK.test(r.text[i])&&!LEAD.test(r.text[i-1])&&score(fs[j],w)>threshold){out.push(r.text.slice(start,i));start=i}}
  out.push(r.text.slice(start));
 }return out
}
export function segmentWords(text,w,mode='char',threshold=0,lex=null){let offset=0;return tokenize(text,w,mode,threshold,lex).map(t=>{let start=offset;offset+=t.length;return {text:t,start,end:offset}})}
