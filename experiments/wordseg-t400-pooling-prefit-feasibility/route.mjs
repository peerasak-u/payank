import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';import{units,pooled}from '../T398-type-pooling-design/unit-features.mjs';
const threshold=Math.log(9);
function exactProposal(z,a,b){return z.proposals.find(q=>q.start===a&&q.end===b)}
function exactPretoken(z,a,b){let s=0;for(let i=0;i<z.pre.length;i++){let e=s+z.pre[i].length;if(s===a&&e===b)return{i,j:i+1,start:s,end:e};s=e}return exactProposal(z,a,b)}
export function route(t,z,heads,stats=null){
 const choose=new Map(),covered=new Set(),native=new Map(z.chosen.map(q=>[q.i,q]));let n=0;
 for(const [a,b]of initialSpans(t)){
  const full=z.chosen.find(q=>q.start===a&&q.end===b);if(!full)continue;
  if(z.chosen.some(q=>q.start<b&&q.end>a&&(q.start<a||q.end>b)))continue;
  n++;const U=units(t,a,b,z.pre),S=heads[0],R=heads[1],A=heads[2];
  if(pooled(U,S.w,S.scale,S.bias)<threshold||pooled(U,R.w,R.scale,R.bias)<threshold)continue;
  const markers=t.slice(a,b).match(/[ก-ฮ]{1,2}\./gu),selected=[];let at=a,ok=true;
  for(let j=0;j<markers.length;j++){const s=at;at+=markers[j].length;let action=pooled(units(t,a,b,z.pre,{index:j,width:markers[j].length-1,total:markers.length}),A.w,A.scale,A.bias),arcs=[];
   if(action>=threshold){const q=exactProposal(z,s,at);if(q)arcs=[q]}
   else if(action<=-threshold){const stem=exactPretoken(z,s,at-1),dot=exactPretoken(z,at-1,at);if(stem&&dot)arcs=[stem,dot]}
   if(!arcs.length){ok=false;break}selected.push(...arcs)
  }
  if(!ok||selected[0]?.i!==full.i||selected.at(-1)?.j!==full.j||selected.some((q,i)=>i&&selected[i-1].j!==q.i))continue;
  for(let i=full.i;i<full.j;i++)covered.add(i);for(const q of selected)choose.set(q.i,q);
  if(stats)stats.repaired++;
 }
 if(stats)stats.eligibleFull+=n;
 if(!covered.size)return z.tokens;
 const out=[];for(let i=0;i<z.pre.length;){const q=choose.get(i)||(!covered.has(i)?native.get(i):null);if(q){out.push(z.pre.slice(i,q.j).join(''));i=q.j}else out.push(z.pre[i++])}
 return out;
}
