// Generic orthographic abbreviation candidate features. No exact-word lookup.
const cls=c=>{let k=c?.charCodeAt(0)||0;return !k?0:/\s/u.test(c)?1:/[\p{N}]/u.test(c)?2:k>=0xe01&&k<=0xe2e?3:k>=0xe30&&k<=0xe4e?4:c==='.'?5:c==='ฯ'?6:7};
const n=(s,re)=>(s.match(re)||[]).length;
export function candidates(tokens){
 const offsets=[0];for(const t of tokens)offsets.push(offsets.at(-1)+t.length);
 const out=[];
 for(let i=0;i<tokens.length;i++){
  let s='';
  for(let j=i;j<tokens.length&&j<i+10;j++){
   s+=tokens[j];if(s.length>10||!/^[ก-๎.]+$/u.test(s))break;
   if(j===i||!/[ก-ฮ]/u.test(s)||!/[.ฯ]$/u.test(s))continue;
   const dot=n(s,/\./g),pai=n(s,/ฯ/g),co=n(s,/[ก-ฮ]/g),parts=s.split('.'),lengths=parts.slice(0,-1).map(x=>x.length);
   let a=[s.length,j-i+1,dot,pai,co,n(s,/[ะ-ฺเ-๎]/g),+(s[0]==='ฯ'),+(s.at(-1)==='.'),+(s.at(-1)==='ฯ'),+(s.includes('..')),Math.max(...lengths,0),Math.min(...lengths,10),lengths.filter(x=>x===1).length,lengths.filter(x=>x===2).length,lengths.filter(x=>x===3).length,parts.at(-1).length];
   for(let p=0;p<6;p++){const c=cls(s[p]);for(let z=0;z<8;z++)a.push(+(c===z))}
   for(const c of [cls(tokens[i-1]?.at(-1)),cls(tokens[j+1]?.[0])])for(let z=0;z<8;z++)a.push(+(c===z));
   out.push({i,j:j+1,start:offsets[i],end:offsets[j+1],x:a})
  }
 }return out
}
export function apply(tokens,cand,prob,threshold){
 const by=new Map;for(let k=0;k<cand.length;k++){const c=cand[k],p=prob[k];if(p<threshold)continue;const prev=by.get(c.i);if(!prev||p>prev.p||p===prev.p&&c.j>prev.j)by.set(c.i,{...c,p})}
 const out=[];for(let i=0;i<tokens.length;){const c=by.get(i);if(c){out.push(tokens.slice(i,c.j).join(''));i=c.j}else out.push(tokens[i++])}return out
}
