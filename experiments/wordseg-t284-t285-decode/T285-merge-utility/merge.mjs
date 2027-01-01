// Inputs are baseline predictions and abstract orthography, not word identity.
export function geometry(s,z,a,b,c,threshold){
 const clip=x=>Math.max(-12,Math.min(12,x));
 const edge=i=>i===0||i===s.length?12:clip(z[i]-threshold);
 const stats=(a,b)=>{let count=0,max=-12,total=0;for(let i=a+1;i<b;i++)if(Number.isFinite(z[i])){const q=edge(i);count++;max=Math.max(max,q);total+=q}return [count,max,count?total/count:-12]};
 const w=s.slice(a,c),left=s.slice(a,b),right=s.slice(b,c);
 const cnt=(x,re)=>[...x].filter(t=>re.test(t)).length;
 return [Math.min(24,b-a),Math.min(24,c-b),Math.min(32,c-a),edge(a),edge(b),edge(c),
  ...stats(a,b),...stats(b,c),cnt(w,/[่้๊๋]/u),cnt(w,/[์]/u),cnt(w,/[ฤฦศษฐฑฒณญฎฏ]/u),cnt(w,/[เแโใไ]/u),
  cnt(w,/[ะาำัิีึืุู]/u),cnt(left,/[ก-ฮ]/u),cnt(right,/[ก-ฮ]/u),
  +/[เแโใไ]/u.test(s[b]),+/[์]/u.test(s[b-1]),+/[่้๊๋]/u.test(s[b-1])];
}
export function chooseCuts(s,z,threshold,tree){
 const cuts=[0];for(let i=1;i<z.length;i++)if(z[i]>threshold)cuts.push(i);cuts.push(s.length);
 const n=cuts.length,score=new Float64Array(n),take=new Uint8Array(n);
 for(let i=2;i<n;i++){
   score[i]=score[i-1];const a=cuts[i-2],b=cuts[i-1],c=cuts[i];if(c-a<7)continue;
   const x=geometry(s,z,a,b,c,threshold);let j=0;
   while(tree.left[j]>=0)j=Math.fround(x[tree.feature[j]])<=tree.threshold[j]?tree.left[j]:tree.right[j];
   const utility=tree.value[j];if(utility>0&&score[i-2]+utility>score[i]){score[i]=score[i-2]+utility;take[i]=1}
 }
 const drop=new Set();for(let i=n-1;i>=2;){if(take[i]){drop.add(cuts[i-1]);i-=2}else i--}
 return cuts.slice(1).filter(c=>!drop.has(c));
}
