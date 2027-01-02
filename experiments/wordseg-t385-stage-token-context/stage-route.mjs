import {initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
import{score,threshold}from '../T371-context-initial-gate/features.mjs';
import{features}from './stage-features.mjs';
function locate(z,a,b){
 const all=z.proposals.filter(q=>q.start===a&&q.end===b),units=[];let at=a;
 // Individual groups identified by existing proposals at supplied shape boundaries.
 return all.length===1?all[0]:null;
}
export function routeArcs(text,z,cfg,w){
 const {pre,proposals,chosen,tokens}=z,offsets=[0];for(const t of pre)offsets.push(offsets.at(-1)+t.length);
 const plans=[],replaced=new Set(),force=new Map();
 for(const [a,b]of initialSpans(text)){
  const whole=locate(z,a,b);if(!whole)continue;
  const markers=text.slice(a,b).match(/[ก-ฮ]{1,2}\./gu);let at=a;
  const arcs=markers.map(t=>{const u=at;at+=t.length;return locate(z,u,at)});
  if(arcs.some(x=>!x)||chosen.some(q=>q.start<b&&q.end>a&&(q.start<a||q.end>b)))continue;
  const logit=score(cfg,w,features(text,a,b,z.pre)),kind=logit>=threshold?'whole':logit<=-threshold?'markers':'native';
  plans.push({a,b,kind,logit});
  if(kind==='native')continue;
  for(let i=whole.i;i<whole.j;i++)replaced.add(i);
  for(const q of kind==='whole'?[whole]:arcs)force.set(q.i,q);
 }
 const native=new Map(chosen.map(q=>[q.i,q])),out=[];
 for(let i=0;i<pre.length;){
  const q=force.get(i)||(!replaced.has(i)?native.get(i):null);
  if(q){out.push(pre.slice(i,q.j).join(''));i=q.j}
  else{out.push(pre[i]);i++}
 }
 if(!plans.some(x=>x.kind!=='native')&&JSON.stringify(out)!==JSON.stringify(tokens))throw Error('native parity');
 return {tokens:out,plans};
}
export function reachable(z,text,a,b){
 const full=locate(z,a,b);if(!full)return false;let at=a;
 const markerArcs=text.slice(a,b).match(/[ก-ฮ]{1,2}\./gu).map(x=>{const u=at;at+=x.length;return locate(z,u,at)});
 return markerArcs.every(Boolean)&&!z.chosen.some(q=>q.start<b&&q.end>a&&(q.start<a||q.end>b));
}
