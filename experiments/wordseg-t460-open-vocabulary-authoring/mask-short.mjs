// Pure prospective native gap mask: nearest safe native gap(s), plus one neighboring
// safe position on each side. No clipping to an endpoint on an empty list.
export function localMask(pos,disputed){
 const mask=new Set;
 for(const q of disputed){let best=Infinity,idx=[];for(let j=0;j<pos.length;j++){const d=Math.abs(pos[j]-q);if(d<best){best=d;idx=[j]}else if(d===best)idx.push(j)}
  for(const j of idx)for(let k=Math.max(0,j-1);k<=Math.min(pos.length-1,j+1);k++)mask.add(pos[k]);}
 return mask;
}
