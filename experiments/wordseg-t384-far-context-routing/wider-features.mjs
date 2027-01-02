// T384 matched far-band only; original 1024 local bins and feature behavior exact.
import {features as localFeatures,width}from '../T371-context-initial-gate/features.mjs';
function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export function features(text,a,b){
 const bins=new Set(localFeatures(text,a,b));
 for(const [side,c]of [['L',text.slice(Math.max(0,a-36),a).split('').reverse().join('')],['R',text.slice(b,b+36)]]){
  for(let i=12;i<c.length;i++)for(let n=2;n<=3&&i+n<=c.length;n++){
   const tag=['far',side,Math.floor((i-12)/8),n,c.slice(i,i+n)].join(':');
   bins.add(fnv(tag)&(width-1));
  }
 }
 return Uint16Array.from([...bins].sort((a,b)=>a-b));
}
