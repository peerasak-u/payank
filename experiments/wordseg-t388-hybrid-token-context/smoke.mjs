import {hybridFeatures,stageOnly}from './features.mjs';import{features as raw}from '../T371-context-initial-gate/features.mjs';import{stageBank}from './stage-bank.mjs';import{features as prior}from '../T385-stage-token-context/stage-features.mjs';
const t='ขอ ให้ ก.ง. อ่าน ป.ว. ตาม ลำดับ วันนี้',pre=['ขอ',' ','ให้',' ','ก','.','ง','.',' ','อ่าน',' ','ป','.','ว','.',' ','ตาม',' ','ลำดับ',' ','วันนี้'],a=t.indexOf('ก.'),b=a+4;
const loc=raw(t,a,b),q=hybridFeatures(t,a,b,pre),s=stageOnly(t,a,b,pre),p=stageBank(t,a,b,pre,1024,true);
if(JSON.stringify([...p])!==JSON.stringify([...prior(t,a,b,pre)]))throw Error('stage tags changed');
if(JSON.stringify([...loc])!==JSON.stringify([...q].filter(x=>x<1024))||!q.some(x=>x>=1024)||!q.every((x,i)=>x>=0&&x<2048&&(!i||q[i-1]<x)))throw Error('bank separation');
const alt=t.replace('ก.ง.','ต.ว.'),p2=pre.map(x=>x==='ก'?'ต':x==='ง'?'ว':x);
for(const fn of [hybridFeatures,stageOnly])if(JSON.stringify([...fn(t,a,b,pre)])!==JSON.stringify([...fn(alt,a,b,p2)]))throw Error('identity leakage');
console.log(JSON.stringify({designOnly:true,noFit:true,controlCoeffs:2048,hybridCoeffs:2048,coefficientConfigBytes:2056,hybridActive:q.length,controlActive:s.length,stageOriginalTagsParity:true,rawBankExact:true,disjointBanks:true,targetIdentityInvariant:true},null,2))
