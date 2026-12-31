// Orthographic class + confidence-profile context. No surface-word lookup.
const clip=(v,m=8)=>Math.max(-m,Math.min(m,v))/m;
const dist=v=>Math.min(16,Math.max(0,v))/16;
const cat=c=>{const k=c?.charCodeAt(0)||0;return k===0?0:k>=0xe01&&k<=0xe2e?1:k>=0xe40&&k<=0xe44?2:k>=0xe48&&k<=0xe4b?3:k>=0xe34&&k<=0xe3a||k===0xe31?4:k===0xe4c||k===0xe47||k===0xe4d?5:6};
export function profiles(text,z,delta,cfg,sy){
 const pos=[0], scores=[8], n=text.length;
 for(let t=1;t<n;t++) if(Number.isFinite(z[t])){pos.push(t);scores.push(z[t]+cfg.lambda*delta[t]-cfg.threshold)}
 pos.push(n);scores.push(8);
 const prev=new Int32Array(pos.length),next=new Int32Array(pos.length);
 let j=0;for(let i=1;i<pos.length;i++){prev[i]=j;if(scores[i]>0)j=i}
 j=pos.length-1;for(let i=j-1;i>=0;i--){next[i]=j;if(scores[i]>0)j=i}
 const out=[];let k=0;
 for(let i=1;i<pos.length-1;i++){
  const t=pos[i];while(k+1<sy.length&&sy[k].end<=t)k++;
  const syl=sy[k],x=[clip(scores[i]),clip(z[t]),clip(delta[t]),dist(t-pos[prev[i]]),dist(pos[next[i]]-t),dist(pos[next[i]]-pos[prev[i]]),dist(t),dist(n-t),dist(syl.end-syl.start),dist(t-syl.start),dist(syl.end-t),+(t===syl.start),dist(sy[k-1]?.text.length||0),dist(sy[k+1]?.text.length||0)];
  for(let a=1;a<=3;a++)for(const d of [-1,1]){
    const q=i+d*a;
    x.push(clip(scores[q]??8),dist(Math.abs(t-(pos[q]??(d<0?0:n)))));
  }
  for(const d of [-2,-1,0,1]){const c=cat(text[t+d]);for(let v=0;v<7;v++)x.push(+(c===v))}
  out.push({t,score:scores[i],x});
 }return out
}
