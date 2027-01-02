import{legal}from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
import{initialSpans}from './projection.mjs';
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
const roleTypes={owner:new Set(['one_entity','distinct_items','unknown']),relationship:new Set(['whole_name','distinct_assignment','unknown']),dotFunction:new Set(['attached','literal','mixed','unknown'])};
export function validateRef(text,r,a,b){
 if(!r||!Array.isArray(r.shortTokens)||r.shortTokens.join('')!==text||r.shortTokens.some(s=>typeof s!=='string'||!s.length||/\s/u.test(s)&&!/^\s+$/u.test(s)))throw Error('invalid short reconstruction/whitespace');
 const egc=new Set([...seg.segment(text)].map(x=>x.index));egc.add(text.length);
 const cuts=new Set([0]),spans=new Set();let at=0;
 for(const t of r.shortTokens){let end=at+t.length;if(!egc.has(end)||end!==text.length&&!legal(text,end))throw Error('short illegal cut');spans.add(at+':'+end);cuts.add(end);at=end}
 const u=r.uncertaintyPositions;if(!Array.isArray(u)||new Set(u).size!==u.length||u.some(x=>!Number.isInteger(x)||x<=0||x>=text.length||!egc.has(x))||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('short invalid uncertainty');
 for(const [name,types]of Object.entries(roleTypes)){const x=r[name];if(!x||!types.has(x.type)||!['high','uncertain'].includes(x.confidence)||!Array.isArray(x.spans))throw Error('role schema '+name);
  if(x.type==='unknown'&&(x.spans.length||x.confidence!=='uncertain')||x.type!=='unknown'&&x.confidence==='high'&&!x.spans.length)throw Error('unknown/empty role '+name);
  const ss=[];for(const q of x.spans){if(!Array.isArray(q)||q.length!==2)throw Error('role range');const [s,e]=q;if(!Number.isInteger(s)||!Number.isInteger(e)||s<0||e>text.length||s>=e||!egc.has(s)||!egc.has(e)||s<b&&e>a||text.slice(s,e).trim()!==text.slice(s,e)||!text.slice(s,e).trim())throw Error('role span illegal '+name);ss.push(q)}
  ss.sort((a,b)=>a[0]-b[0]);if(ss.some((q,i)=>i&&q[0]<ss[i-1][1]))throw Error('role spans overlap '+name)
 }
 return{cuts,spans,u:new Set(u),unlocalized:r.confidence==='uncertain'&&!u.length};
}
function agreed(A,B,p){return A.u.has(p)||B.u.has(p)||A.cuts.has(p)!==B.cuts.has(p)?null:+A.cuts.has(p)}
export function targetFactor(text,A,B,s,e,y){
 if(A.unlocalized||B.unlocalized||agreed(A,B,s)!==1||agreed(A,B,e)!==1)return{eligible:false,reason:'endpoint/uncertainty'};
 if(!initialSpans(text).some(([a,b])=>a===s&&b===e))return{eligible:false,reason:'shape'};
 let at=s;const spans=text.slice(s,e).match(/[ก-ฮ]{1,2}\./gu).map(x=>{let u=at;at+=x.length;return[u,at]});
 const inter=spans.slice(0,-1).map(x=>({at:x[1],label:agreed(A,B,x[1])}));
 const whole=A.spans.has(s+':'+e)&&B.spans.has(s+':'+e)&&![...A.u,...B.u].some(p=>p>=s&&p<=e);
 if(!inter.every(x=>x.label===Number(!y))||y&&!whole)return{eligible:false,reason:'inter/whole disagreement'};
 const attachment=[];let contradiction=false;
 if(!y)for(const [a,b]of spans){const uncertain=[...A.u,...B.u].some(p=>p>=a&&p<=b);
  function type(r){if(r.spans.has(a+':'+b))return 1;if(r.spans.has(a+':'+(b-1))&&r.spans.has((b-1)+':'+b))return 0;return null}
  const x=type(A),z=type(B);if(!uncertain&&x!==null&&z!==null&&x!==z)contradiction=true;
  attachment.push({start:a,end:b,label:!uncertain&&x===z?x:null})
 }
 if(contradiction)return{eligible:false,reason:'exact attachment contradiction'};
 return{eligible:true,inter,attachment,whole};
}
