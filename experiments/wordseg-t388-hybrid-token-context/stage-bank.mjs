import {initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
export const width=2048;
function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function category(t){
 if(/^\p{N}+(?:[.,:/-]\p{N}+)*$/u.test(t))return 'num';
 if(t==='ฯ'||/^\p{P}+$/u.test(t))return 'punct';
 if(/^[ก-๎]+$/u.test(t))return 'thai';
 if(/^[A-Za-z]+$/u.test(t))return 'latin';
 if(/[\p{L}\p{N}]/u.test(t))return 'mixed';
 return 'other';
}
function bucket(n){return n<2?n:n<4?2:3}
function lenBucket(n){return n<=2?n:n<=4?3:n<=8?4:5}
export function stageBank(text,a,b,pre,bankWidth=2048,includeShape=true){
 const shape=text.slice(a,b),parts=shape.split('.').slice(0,-1);
 if(!/^(?:[ก-ฮ]{1,2}\.){2,4}$/u.test(shape))throw Error('candidate shape');
 if(![1024,2048].includes(bankWidth))throw Error('bank width');
 const tags=[],add=(...z)=>tags.push(z.join(':'));
 if(includeShape){
 add('N',parts.length);add('W',parts.map(p=>p.length).join(''));
 const singles=parts.every(x=>x.length===1);add('single',+singles);
 let progress='n/a',repeat=0;
 if(singles){const cp=parts.map(x=>x.charCodeAt(0)),d=cp.slice(1).map((x,i)=>x-cp[i]);repeat=+(new Set(cp).size!==cp.length);
  progress=d.every(x=>x===1)?'adjAsc':d.every(x=>x===-1)?'adjDesc':d.every(x=>x>0)?'asc':d.every(x=>x<0)?'desc':'other';}
 add('order',progress);add('repeat',repeat);}
 let at=0;const tok=pre.map(t=>{let s=at;at+=t.length;return {t,s,e:at}});
 if(at!==text.length||pre.join('')!==text)throw Error('pretoken surface');
 const left=tok.findIndex(x=>x.s===a),right=tok.findIndex(x=>x.e===b);
 if(left<0||right<left)throw Error('unaligned pretoken target');
 const others=initialSpans(text).filter(([i,j])=>i!==a||j!==b);
 for(const [side,start,step]of [['L',left-1,-1],['R',right+1,1]]){
  let n=0,gap=0,i=start;
  for(;i>=0&&i<tok.length&&n<8;i+=step){
   const x=tok[i],t=x.t;
   if(/^\s+$/u.test(t)){gap=Math.min(4,gap+t.length);continue}
   const d=bucket(n++),cat=category(t);add(side,d,'cat',cat);add(side,d,'len',lenBucket(t.length));add(side,d,'gap',gap);gap=0;
   if(cat==='punct')add(side,d,'punc',t==='.'?'dot':t==='ฯ'?'pai':/[,:;]/u.test(t)?'separator':/[!?]/u.test(t)?'terminal':'other');
   if(others.some(([u,v])=>x.s<v&&x.e>u)){add(side,d,'otherShape');continue}
   const local=side==='L'?t.slice(-12):t.slice(0,12);
   for(let j=0;j<local.length;j++)for(let w=1;w<=3&&j+w<=local.length;w++)add(side,d,w,local.slice(j,j+w));
  }
  add(side,'neighbors',n);add(side,'edge',+(i<0||i>=tok.length));
 }
 return Uint16Array.from([...new Set(tags.map(t=>fnv(t)&(bankWidth-1)))].sort((a,b)=>a-b));
}
