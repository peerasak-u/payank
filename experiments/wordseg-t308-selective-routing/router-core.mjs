// Pure inference-side features; no lexical identity, dictionary, gold or training lookup.
export const N=10;
export function candidates(base,context,text,threshold=-.3){
 const n=text.length,ends=[0];for(let j=1;j<n;j++)if(base[j]>threshold)ends.push(j);ends.push(n);
 const out=[];let cursor=1;
 for(let j=1;j<n;j++){
  if(!Number.isFinite(context[j])||!Number.isFinite(base[j]))continue;
  while(ends[cursor]<j)cursor++;
  const s=base[j]-threshold,c=context[j],cut=s>0,other=c>0;if(cut===other)continue;
  const dir=other?1:-1,L=ends[cursor-1],R=cut?ends[cursor+1]:ends[cursor];
  if(!(L<j&&j<R))throw Error('geometry');
  const a=Math.log1p(Math.min(12,Math.abs(s))),b=Math.log1p(Math.min(12,Math.abs(c)));
  const x=[1,dir,a,b,dir*a,dir*b,Math.log1p(Math.min(16,j-L)),Math.log1p(Math.min(16,R-j)),+/[ก-ฮ]/u.test(text[j-1]),+/[เ-ไ]/u.test(text[j])];
  out.push({j,L,R,dir,x});
 }
 return out;
}
export function utility(z,g,start){
 const L=z.L+start,J=z.j+start,R=z.R+start;
 const split=+g.has(L+':'+J) + +g.has(J+':'+R),merged=+g.has(L+':'+R);
 return z.dir*(split-merged-.45);
}
export function select(cands,w){
 const accept=cands.map(o=>({...o,value:o.x.reduce((a,x,i)=>a+x*w[i],0)})).filter(o=>o.value>.1).sort((a,b)=>b.value-a.value||a.j-b.j);
 const selected=[];for(const z of accept){if(selected.some(a=>a.L<z.R&&z.L<a.R))continue;selected.push(z);}
 return selected;
}
