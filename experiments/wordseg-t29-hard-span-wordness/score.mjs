import fs from 'node:fs';
import {segment} from '../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
import {tokenize} from '../arena-t25-nodict-contrast/package/node-loader.mjs';
import {feats} from './span-features.mjs';
const model=JSON.parse(fs.readFileSync(new URL('./frozen-shape-model.json',import.meta.url)));
const sigmoid=x=>1/(1+Math.exp(-x));
export function spanScore(f){const x=model.model.cols.map(i=>(f[i]-model.mean[i])/model.std[i]);const [a,b]=model.model.weights,[c,d]=model.model.biases;let z=d[0];for(let j=0;j<c.length;j++){let h=c[j];for(let i=0;i<x.length;i++)h+=x[i]*a[i][j];z+=Math.tanh(h)*b[j][0]}return sigmoid(z)}
const TH=/^[ก-ฮะ-ฺเ-๎]+$/u;
export function candidatesFor(text){
 const toks=tokenize(text),sy=segment(text,{lexicon:false,context:false});let off=0;const offsets=[0];for(const t of toks){off+=t.length;offsets.push(off)}
 const sa=new Map(sy.map((s,i)=>[s.start,i])),sb=new Map(sy.map((s,i)=>[s.end,i]));
 const edges=[];for(let a=0;a<toks.length;a++){for(let b=a+2;b<=Math.min(toks.length,a+4);b++){let start=offsets[a],end=offsets[b],w=text.slice(start,end);if(!TH.test(w)||w.length>20)break;const i=sa.get(start),j=sb.get(end);if(i===undefined||j===undefined||j<=i||j-i>=6)continue;
 edges.push({a,b,p:spanScore(feats(text,i,j,sy)),start,end})}}
 return {toks,offsets,edges}
}
export function merge(text,profile,threshold,penalty){const {toks,offsets,edges}=profile;const N=toks.length;let dp=new Float64Array(N+1),next=new Int32Array(N);for(let i=N-1;i>=0;i--){dp[i]=dp[i+1];next[i]=i+1;for(const e of edges)if(e.a===i&&e.p>=threshold){let gain=Math.log(e.p/(1-e.p))-Math.log(threshold/(1-threshold))-penalty*(e.b-e.a-2);if(gain+dp[e.b]>dp[i]){dp[i]=gain+dp[e.b];next[i]=e.b}}}let out=[];for(let i=0;i<N;){out.push(text.slice(offsets[i],offsets[next[i]]));i=next[i]}return out}
