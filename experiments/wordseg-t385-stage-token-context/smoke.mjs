import {features}from './stage-features.mjs';import{performance}from'node:perf_hooks';
const text='ขอ ให้ ก.ง. อ่าน ป.ว. ตาม ลำดับ วันนี้',pre=['ขอ',' ','ให้',' ','ก','.','ง','.',' ','อ่าน',' ','ป','.','ว','.',' ','ตาม',' ','ลำดับ',' ','วันนี้'],a=text.indexOf('ก.'),b=a+4;
const f=features(text,a,b,pre),change=text.replace('ก.ง.','ต.ว.'),p=pre.map(t=>t==='ก'?'ต':t==='ง'?'ว':t);if(JSON.stringify([...f])!==JSON.stringify([...features(change,a,b,p)]))throw Error('target identity');
const other=text.replace('ป.ว.','ค.ท.'),o=pre.map(t=>t==='ป'?'ค':t==='ว'?'ท':t);if(JSON.stringify([...f])!==JSON.stringify([...features(other,a,b,o)]))throw Error('other shape identity');
let sink=0,t=performance.now();for(let i=0;i<10000;i++)sink+=features(text,a,b,pre).length;const ms=performance.now()-t;
let conflict=false;try{features(text,a+1,b,pre)}catch{conflict=true}if(!conflict)throw Error('unaligned');
console.log(JSON.stringify({designOnly:true,noFit:true,features:f.length,innerIdentityInvariant:true,neighborShapeIdentityInvariant:true,unalignedAbstentionRequired:true,featureOnly10000CallsMs:ms,sink},null,2))
