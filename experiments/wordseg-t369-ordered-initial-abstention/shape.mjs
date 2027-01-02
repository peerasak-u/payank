// Generic ordered initial ambiguity test (no string-specific table).
import {initialSpans,protectInitials} from '../T358-dotted-initial-shape/shape.mjs';
export function orderedMarkers(s){
 if(!/^(?:[ก-ฮ]\.){2,4}$/u.test(s))return false;
 const cps=s.split('.').slice(0,-1).map(x=>x.charCodeAt(0)),d=cps[1]-cps[0];
 return Math.abs(d)===1&&cps.every((x,i)=>i===0||x-cps[i-1]===d);
}
export function eligibleSpans(t){return initialSpans(t).filter(([a,b])=>!orderedMarkers(t.slice(a,b)))}
