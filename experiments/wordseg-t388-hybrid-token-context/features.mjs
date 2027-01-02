import {features as local}from '../T371-context-initial-gate/features.mjs';
import {stageBank}from './stage-bank.mjs';
export const width=2048;
export function stageOnly(text,a,b,pre){return stageBank(text,a,b,pre,2048,true)}
// Explicit offset avoids collisions between distinct feature families.
export function hybridFeatures(text,a,b,pre){
 const aBank=local(text,a,b),bBank=stageBank(text,a,b,pre,1024,false);
 return Uint16Array.from([...aBank,...Array.from(bBank,x=>1024+x)]);
}
export function score(cfg,weights,idx){if(weights.length!==width)throw Error('gate size');let sum=0;for(const j of idx)sum+=weights[j];return sum*cfg.scale+cfg.bias}
export const threshold=Math.log(9);
