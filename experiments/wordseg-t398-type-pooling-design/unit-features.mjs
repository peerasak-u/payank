// T398: separate token evidence units, not flattened context features.
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h&511}
const blank=/^\s+$/u;
function cat(t){if(/^\p{N}+$/u.test(t))return 'num';if(t==='ฯ'||/^\p{P}+$/u.test(t))return 'punct';if(/^[ก-๎]+$/u.test(t))return 'thai';if(/^[A-Za-z]+$/u.test(t))return 'latin';return 'other'}
function spans(t){return [...t.matchAll(/(?:^|(?<=\s))(?:[ก-ฮ]{1,2}\.){2,4}(?=$|\s)/gu)].map(x=>[x.index,x.index+x[0].length])}
export function units(text,a,b,pre,marker=null){
 const s=text.slice(a,b),parts=s.split('.').slice(0,-1);if(!/^(?:[ก-ฮ]{1,2}\.){2,4}$/u.test(s))throw Error('target shape');
 const shared=['count:'+parts.length,'width:'+parts.map(x=>x.length).join('')],single=parts.every(x=>x.length===1);shared.push('single:'+single);
 if(single){let p=parts.map(x=>x.charCodeAt(0)),d=p.slice(1).map((x,i)=>x-p[i]);shared.push('order:'+(d.every(x=>x===1)?'adjAsc':d.every(x=>x===-1)?'adjDesc':d.every(x=>x>0)?'asc':d.every(x=>x<0)?'desc':'other'),'repeat:'+(new Set(p).size!==p.length))}
 if(marker)shared.push('marker-index:'+marker.index,'marker-width:'+marker.width,'marker-count:'+marker.total);
 let at=0;const tok=pre.map(t=>{let s=at;at+=t.length;return{t,s,e:at}});if(at!==text.length||pre.join('')!==text)throw Error('pre tokens');
 const L=tok.findIndex(x=>x.s===a),R=tok.findIndex(x=>x.e===b);if(L<0||R<L)throw Error('unaligned target');
 const other=spans(text).filter(([i,j])=>i!==a||j!==b),out=[];
 for(const [side,start,step]of [['L',L-1,-1],['R',R+1,1]]){
  let n=0,gap=0,breaks=0;
  for(let i=start;i>=0&&i<tok.length&&n<48;i+=step){
   const x=tok[i],t=x.t;if(blank.test(t)){gap=Math.min(4,gap+t.length);continue}
   n++;const tags=[...shared,side,'dist:'+(n<=8?0:n<=24?1:2),'len:'+(t.length<=2?t.length:t.length<=4?3:t.length<=8?4:5),'cat:'+cat(t),'gap:'+gap,'breaks:'+Math.min(4,breaks)];gap=0;
   if(/[.!?;:ฯ]/u.test(t))breaks++;
   if(other.some(([u,v])=>x.s<v&&x.e>u))tags.push('other-shape');else{const q=side==='L'?t.slice(-12):t.slice(0,12);for(let j=0;j<q.length;j++)for(let w=1;w<=3&&j+w<=q.length;w++)tags.push('gram:'+w+':'+q.slice(j,j+w))}
   out.push(Uint16Array.from([...new Set(tags.map(hash))].sort((a,b)=>a-b)));
  }
 }
 return out;
}
function lse(v){if(!v.length)return 0;let m=Math.max(...v),sum=0;for(let x of v)sum+=Math.exp(x-m);return m+Math.log(sum)}
export function pooled(uu,weights,scale,bias){if(weights.length!==1024)throw Error('two banks');
 const a=[],b=[];for(const f of uu){let x=0,y=0;for(const j of f){x+=weights[j];y+=weights[512+j]}a.push(Math.max(-12,Math.min(12,x*scale)));b.push(Math.max(-12,Math.min(12,y*scale)))}
 return bias+lse(a)-lse(b)
}
