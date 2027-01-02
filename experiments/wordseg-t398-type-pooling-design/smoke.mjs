import{units,pooled}from './unit-features.mjs';import{performance}from'node:perf_hooks';
const text='เขา ช่วย จัด กลุ่ม นักเรียน และ ก.ข. ไป ถาม ช่าง ป.ว. ก่อน จด รายการ คนละ ช่อง',pre=text.split(/( )/).filter(Boolean),a=text.indexOf('ก.'),b=a+4;
// Mock exact stage tokens split dotted groups; no real model loaded.
const sp=pre.flatMap(t=>/^(?:[ก-ฮ]\.){2}$/.test(t)?t.split(''):t);
const f=units(text,a,b,sp),alt=text.replace('ก.ข.','ต.ถ.'),p=sp.map((x,i)=>{const at=sp.slice(0,i).join('').length;return at===a?'ต':at===a+2?'ถ':x});
if(JSON.stringify(f.map(x=>[...x]))!==JSON.stringify(units(alt,a,b,p).map(x=>[...x])))throw Error('target identity');
const w=new Int8Array(1024);if(Math.abs(pooled(f,w,1,0))>1e-9)throw Error('balanced pool');
let sink=0,t=performance.now();for(let j=0;j<10000;j++){const x=units(text,a,b,sp);sink+=pooled(x,w,.01,0)+x.length}
console.log(JSON.stringify({designOnly:true,noFit:true,evidenceUnits:f.length,featurePool10000CallsMs:performance.now()-t,coefficientConfigBytes:3096,targetIdentityInvariant:true,balancedEmptyWeights:true,sink},null,2))
