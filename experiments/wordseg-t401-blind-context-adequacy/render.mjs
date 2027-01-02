import{initialSpans}from'../T358-dotted-initial-shape/shape.mjs';
import{features as actualFeatures}from'../T385-stage-token-context/stage-features.mjs';
// Pure renderer: never calls a model. Actual runner supplies root-fixed pretoken-only provider.
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function category(t){
 if(/^\p{N}+(?:[.,:/-]\p{N}+)*$/u.test(t))return'num';
 if(t==='ฯ'||/^\p{P}+$/u.test(t))return'punct';
 if(/^[ก-๎]+$/u.test(t))return'thai';
 if(/^[A-Za-z]+$/u.test(t))return'latin';
 if(/[\p{L}\p{N}]/u.test(t))return'mixed';
 return'other';
}
const bucket=n=>n<2?n:n<4?2:3,lenBucket=n=>n<=2?n:n<=4?3:n<=8?4:5;
const punc=t=>t==='.'?'dot':t==='ฯ'?'pai':/[,:;]/u.test(t)?'separator':/[!?]/u.test(t)?'terminal':'other';
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
function shapeOf(shape){const parts=shape.split('.').slice(0,-1),single=parts.every(x=>x.length===1);let order='n/a',repeat=0;
 if(single){const cp=parts.map(x=>x.charCodeAt(0)),d=cp.slice(1).map((x,i)=>x-cp[i]);repeat=+(new Set(cp).size!==cp.length);
 order=d.every(x=>x===1)?'adjAsc':d.every(x=>x===-1)?'adjDesc':d.every(x=>x>0)?'asc':d.every(x=>x<0)?'desc':'other'}
 return{N:parts.length,W:parts.map(x=>x.length).join(''),single:+single,order,repeat};
}
function tokenRows(text,pre){if(pre.join('')!==text)throw Error('pretoken surface');let at=0;return pre.map(t=>{const s=at;at+=t.length;return{t,s,e:at}})}
const overlap=(x,s,e)=>x.s<e&&x.e>s;
function clippedToken(t,side){return side==='L'?t.slice(-12):t.slice(0,12)}
function retained(text,a,b,rows,others,shape){
 const left=rows.findIndex(x=>x.s===a),right=rows.findIndex(x=>x.e===b);if(left<0||right<left)return null;
 const result={shape,sides:{}};
 for(const[side,start,step]of[['L',left-1,-1],['R',right+1,1]]){
  let n=0,gap=0,i=start;const units=[];
  for(;i>=0&&i<rows.length&&n<8;i+=step){
   const x=rows[i],t=x.t;if(/^\s+$/u.test(t)){gap=Math.min(4,gap+t.length);continue}
   const d=bucket(n++),cat=category(t),len=lenBucket(t.length),g=gap;gap=0;
   const meta={d,cat,len,gap:g};if(cat==='punct')meta.punc=punc(t);
   if(others.some(([s,e])=>overlap(x,s,e)))units.push({...meta,otherShape:true});
   else units.push({...meta,local:clippedToken(t,side)});
  }
  result.sides[side]={neighbors:n,edge:+(i<0||i>=rows.length),units};
 }
 return result;
}
// Recompute actual 1024-bank input from the canonical retained record as invariant.
// This uses only information visible in Arm A record, no unretained text.
function vectorFromRecord(r){
 const tags=[],add=(...v)=>tags.push(v.join(':'));for(const k of['N','W','single','order','repeat'])add(k,r.shape[k]);
 for(const side of['L','R']){
  const s=r.sides[side];for(const u of s.units){
   add(side,u.d,'cat',u.cat);add(side,u.d,'len',u.len);add(side,u.d,'gap',u.gap);
   if(u.punc!==undefined)add(side,u.d,'punc',u.punc);
   if(u.otherShape){add(side,u.d,'otherShape');continue}
   for(let j=0;j<u.local.length;j++)for(let n=1;n<=3&&j+n<=u.local.length;n++)add(side,u.d,n,u.local.slice(j,j+n))
  }add(side,'neighbors',s.neighbors);add(side,'edge',s.edge);
 }
 return Uint16Array.from([...new Set(tags.map(x=>fnv(x)&1023))].sort((a,b)=>a-b));
}
function bitVector(indices){const b=new Uint8Array(128);for(const i of indices)b[i>>3]|=1<<(i&7);return b}
function clause(text,a,b,rows,others,shape){
 const all=[[a,b],...others];
 const protectedTok=x=>all.some(([s,e])=>overlap(x,s,e));
 const delim=x=>!protectedTok(x)&&((/^\s+$/u.test(x.t)&&/[\r\n]/u.test(x.t))||(category(x.t)==='punct'&&/[.!?…;。！？；]/u.test(x.t)));
 let start=0,end=text.length;
 for(const x of rows){if(x.e<=a&&delim(x))start=Math.max(start,x.e);if(x.s>=b&&delim(x)){end=Math.min(end,x.s);break}}
 const bounds=new Set([...seg.segment(text)].map(v=>v.index));bounds.add(text.length);
 let l=Math.max(start,a-160),r=Math.min(end,b+160);while(l<a&&!bounds.has(l))l++;while(r>b&&!bounds.has(r))r--;
 if(!(l<=a&&r>=b))throw Error('clause bounds');
 const units=[];
 for(const x of rows){if(!overlap(x,l,r))continue;
  if(overlap(x,a,b)){if(x.s===a)units.push({target:shape});continue}
  if(others.some(([s,e])=>overlap(x,s,e))){
   const cat=category(x.t),u={otherShape:true,cat,len:lenBucket(x.t.length)};if(cat==='punct')u.punc=punc(x.t);units.push(u);
  }else units.push({literal:text.slice(Math.max(x.s,l),Math.min(x.e,r))});
 }
 return {shape,leftClipped:l>start||start>0,rightClipped:r<end||end<text.length,units};
}
export function render(text,a,b,pre){
 const spans=initialSpans(text);if(!spans.some(([s,e])=>s===a&&e===b))throw Error('target not existing standalone shape');
 const others=spans.filter(([s,e])=>s!==a||e!==b),shape=shapeOf(text.slice(a,b)),rows=tokenRows(text,pre);
 const A=retained(text,a,b,rows,others,shape);if(!A)return{supported:false,reason:'unaligned target'};
 const actual=actualFeatures(text,a,b,pre),recon=vectorFromRecord(A);if(actual.length!==recon.length||actual.some((x,i)=>x!==recon[i]))throw Error('retained representation mismatch');
 const B=clause(text,a,b,rows,others,shape);
 return{supported:true,A,B,actual1024Bits:Buffer.from(bitVector(actual)).toString('hex')};
}
// Only sanitized content, human-readable. Include exact structural metadata, no raw offsets/IDs.
// Natural-order slices are a human content upper bound; binary model vector is not shown.
export function displayA(A){
 const sh='[TARGET shape: '+JSON.stringify(A.shape)+']';
 const unit=u=>{const v={...u};if(v.otherShape)v.local='[OTHER DOTTED SHAPE]';return JSON.stringify(v)};
 return ['LEFT retained neighbors (natural reading order, distance buckets nearer = smaller)',
 ...A.sides.L.units.slice().reverse().map(unit),'L metadata '+JSON.stringify({neighbors:A.sides.L.neighbors,edge:A.sides.L.edge}),sh,
 'RIGHT retained neighbors',...A.sides.R.units.map(unit),'R metadata '+JSON.stringify({neighbors:A.sides.R.neighbors,edge:A.sides.R.edge})].join('\n');
}
export function displayB(B){
 const text=B.units.map(u=>u.target?'[TARGET shape: '+JSON.stringify(u.target)+']':u.otherShape?'[OTHER DOTTED SHAPE '+JSON.stringify({cat:u.cat,len:u.len,punc:u.punc})+']':u.literal).join('');
 return (B.leftClipped?'[LEFT OMITTED] ':'')+text+(B.rightClipped?' [RIGHT OMITTED]':'');
}
