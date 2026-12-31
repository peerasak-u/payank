import fs from 'node:fs';
import {orthography,featureNames} from './orthography.mjs';
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)));
const classModel=read('./orthographic-class-model.json'),candidateModels=read('./candidate-models-frozen.json'),results=read('./candidate-aggregate.json');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),logit=p=>Math.log(clamp(p,1e-7,1-1e-7)/(1-clamp(p,1e-7,1-1e-7)));
function typefeat(x){
 const z=classModel.coef.map((v,i)=>v.reduce((a,b,j)=>a+b*(x[j]-classModel.scaleMean[j])/classModel.scaleStd[j],classModel.bias[i]));
 const max=Math.max(...z),p=z.map(v=>Math.exp(v-max));const den=p.reduce((a,b)=>a+b,0);for(let i=0;i<p.length;i++)p[i]/=den;
 let h=0;for(const q of p)h-=q*Math.log(Math.max(q,1e-12));
 const ds=classModel.classes.map(k=>{const g=classModel.shapeDensity[k];let v=0;for(let i=0;i<x.length;i++)v-=.5*((x[i]-g.mean[i])/g.std[i])**2+Math.log(g.std[i]);return clamp(v/x.length,-50,10)});
 return [...p,h,Math.max(...p),...ds,Math.max(...ds)];
}
function evaluate(model,x,type){
 let f=model.mode==='geometry'?x.slice(0,2):model.mode==='raw_shape'?x:model.mode==='geometry_plus_type'?[...x.slice(0,2),...type]:[...x,...type];
 let z=f.map((v,i)=>(v-model.scalerMean[i])/model.scalerStd[i]);if(model.kind==='logistic')return z.reduce((s,v,i)=>s+v*model.weights[i],model.bias);
 const [a,b]=model.weights,[c,d]=model.biases;let result=d[0];for(let j=0;j<c.length;j++){let h=c[j];for(let i=0;i<z.length;i++)h+=z[i]*a[i][j];result+=Math.tanh(h)*b[j][0]}return result;
}
export function wordness(t){
 if(t.length<2||t.length>20)return [0,0];
 const f=orthography(t);if(f.syllableCount<1||f.syllableCount>6)return [0,0];
 const x=featureNames.map(k=>f[k]);const tfeat=typefeat(x);return [
 clamp(evaluate(candidateModels.raw,x,tfeat)-logit(results.arms[candidateModels.fitBestRaw].threshold),-8,8),
 clamp(evaluate(candidateModels.type,x,tfeat)-logit(results.arms[candidateModels.fitBestType].threshold),-8,8)
 ];
}
