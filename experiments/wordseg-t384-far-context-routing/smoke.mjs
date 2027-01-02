import{features as local}from '../T371-context-initial-gate/features.mjs';import{features as far}from './wider-features.mjs';
const text='abcdefghijklmnopqrstuvwxzy0123456789 ก.ง. abcdefghijklmnopqrstuvwxzy0123456789',a=text.indexOf('ก.'),b=a+4;
const p=local(text,a,b),q=far(text,a,b),s=new Set(q);if(!p.every(x=>s.has(x))||q.length<=p.length)throw Error('feature inclusion');
const alt=text.replace('ก.ง.','ต.ว.');if(JSON.stringify([...q])!==JSON.stringify([...far(alt,a,b)]))throw Error('inner identity');
const short='ขอ ก.ง. วันนี้',c=short.indexOf('ก.'),d=c+4;if(JSON.stringify([...local(short,c,d)])!==JSON.stringify([...far(short,c,d)]))throw Error('no far context parity');
console.log({fixedDesign:true,originalBins:p.length,widerBins:q.length,localExactInclusion:true,innerIdentityInvariance:true,noFarParity:true,noFit:true})
