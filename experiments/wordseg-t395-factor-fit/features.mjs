import{features as stage}from '../T385-stage-token-context/stage-features.mjs';
export function sepFeatures(t,a,b,pre){return stage(t,a,b,pre)}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export function attachFeatures(t,a,b,pre,j,width,total){const f=new Set(stage(t,a,b,pre));for(const tag of ['A:index:'+j,'A:width:'+width,'A:count:'+total,'A:pos:'+(j===0?'first':j===total-1?'last':'middle')])f.add(hash(tag)&1023);return Uint16Array.from([...f].sort((a,b)=>a-b))}
export function score(g,x){let sum=0;for(const j of x)sum+=g.w[j];return sum*g.scale+g.bias}
export const th=Math.log(9)
