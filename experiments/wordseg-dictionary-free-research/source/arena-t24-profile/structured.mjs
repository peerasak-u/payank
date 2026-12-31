// Length-conditioned segmental decoder. All score inputs are learned, no token lookup.
import {syllableFeatures} from './package/base/syllable-features.mjs';
export function logits(config,x){let a=x;for(let k=0;k<config.weights.length;k++){const w=config.weights[k],b=config.biases[k],z=b.slice();for(let i=0;i<a.length;i++)for(let j=0;j<z.length;j++)z[j]+=a[i]*w[i][j];a=k+1<config.weights.length?z.map(v=>Math.max(0,v)):z}return a}
const lse=a=>{let m=Math.max(...a);return m+Math.log(a.reduce((s,x)=>s+Math.exp(x-m),0))};
export function buildGraph(s,features,model,prior){
 const n=s.length,sy=syllableFeatures(s).sy,points=[0,...features.map(x=>x.t),n],scores=[0,...features.map(x=>x.score),0],S=points.length;
 const begin=Array.from({length:S},()=>[0,0,0]),inside=Array.from({length:S},()=>[0,0,0]);
 for(let i=1;i<S-1;i++){const p=logits(model,features[i-1].x),a=lse(p.slice(0,3)),b=lse(p.slice(3));for(let j=0;j<3;j++){inside[i][j]=Math.max(-6,Math.min(3,p[j]-a-prior[j]));begin[i][j]=Math.max(-6,Math.min(3,p[j+3]-b-prior[j+3]))}}
 const prefix=Array.from({length:S+1},()=>[0,0,0]);for(let i=0;i<S;i++)for(let j=0;j<3;j++)prefix[i+1][j]=prefix[i][j]+inside[i][j];
 const first=[],last=[];let q=0;for(const p of points){while(q+1<sy.length&&sy[q].end<=p)q++;first.push(q);last.push(p===sy[q]?.start?q-1:q)}
 // Fixed cap for regular candidates. Preserve all baseline segments even if unusually long.
 const edges=Array.from({length:S},()=>[]);let prev=0;
 for(let j=1;j<S;j++){
  for(let i=j-1;i>=0&&points[j]-points[i]<=24;i--){
   const len=Math.max(1,last[j]-first[i]+1),k=Math.min(3,len)-1;
   const count=Math.max(1,j-i-(i===0?1:0));
   const aux=(begin[i][k]+prefix[j][k]-prefix[i+1][k])/count;
   edges[j].push({i,aux});
  }
  if((j===S-1||scores[j]>0)&& !edges[j].some(e=>e.i===prev))edges[j].push({i:prev,aux:0});
  if(j===S-1||scores[j]>0)prev=j;
 }
 return {s,points,scores,edges}
}
export function decode(g,lambda){
 const {s,points,scores,edges}=g,N=points.length,dp=new Float64Array(N).fill(-Infinity),back=new Int32Array(N);dp[0]=0;
 for(let j=1;j<N;j++)for(const {i,aux}of edges[j]){const score=dp[i]+scores[j]+lambda*aux;if(score>dp[j]){dp[j]=score;back[j]=i}}
 let j=N-1,ans=[];while(j>0){const i=back[j];ans.push(s.slice(points[i],points[j]));j=i}return ans.reverse()
}
