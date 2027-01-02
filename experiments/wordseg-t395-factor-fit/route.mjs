import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
import{sepFeatures,attachFeatures,score,th}from './features.mjs';
function exactProposal(z,s,e){let a=z.proposals.filter(q=>q.start===s&&q.end===e);return a.length===1?a[0]:null}
function preArc(z,s,e){let at=0;for(let i=0;i<z.pre.length;i++){const end=at+z.pre[i].length;if(at===s&&end===e)return {i,j:i+1,start:s,end:e};at=end}return exactProposal(z,s,e)}
export function markerArcs(z,t,s,e){const m=t.slice(s,e).match(/[ก-ฮ]{1,2}\./gu);let at=s;return m.map(x=>{let a=at;at+=x.length;return {s:a,e:at,width:x.length-1,attach:exactProposal(z,a,at),stem:preArc(z,a,at-1),dot:preArc(z,at-1,at)}})}
export function factorRoute(t,z,S,A){
 const fullPlans=[],plans=[],overrides=new Map(),covered=new Set(),native=new Map(z.chosen.map(q=>[q.i,q]));
 for(const [s,e]of initialSpans(t)){
  const chosen=z.chosen.find(q=>q.start===s&&q.end===e);if(!chosen)continue; // preserve native separated and nonwhole exactly
  if(z.chosen.some(q=>q.start<e&&q.end>s&&(q.start<s||q.end>e)))continue;
  const sep=score(S,sepFeatures(t,s,e,z.pre));if(sep<th){plans.push({s,e,action:'abstain-S',sep});continue}
  const arcs=markerArcs(z,t,s,e),chosenArcs=[],decisions=[];let ok=true;
  for(let j=0;j<arcs.length;j++){
   const q=arcs[j],a=score(A,attachFeatures(t,s,e,z.pre,j,q.width,arcs.length));
   let p=[];if(a>=th&&q.attach)p=[q.attach];else if(a<=-th&&q.stem&&q.dot)p=[q.stem,q.dot];
   else{const old=z.chosen.filter(x=>x.start>=q.s&&x.end<=q.e);if(old.length&&old[0].start===q.s&&old.at(-1).end===q.e&&old.every((x,i)=>!i||old[i-1].end===x.start))p=old;}
   if(!p.length){ok=false;break}decisions.push(a>=th?1:a<=-th?0:null);chosenArcs.push(...p)
  }
  if(!ok||chosenArcs[0]?.i!==chosen.i||chosenArcs.at(-1)?.j!==chosen.j||chosenArcs.some((q,i)=>i&&chosenArcs[i-1].j!==q.i)){plans.push({s,e,action:'abstain-A',sep});continue}
  for(let i=chosen.i;i<chosen.j;i++)covered.add(i);for(const q of chosenArcs)overrides.set(q.i,q);
  plans.push({s,e,action:'repair',sep,decisions});fullPlans.push([s,e])
 }
 const out=[];for(let i=0;i<z.pre.length;){const q=overrides.get(i)||(!covered.has(i)?native.get(i):null);if(q){out.push(z.pre.slice(i,q.j).join(''));i=q.j}else out.push(z.pre[i++])}
 if(!fullPlans.length&&JSON.stringify(out)!==JSON.stringify(z.tokens))throw Error('native parity');
 return{tokens:out,plans}
}
