import fs from'node:fs';import{typedCertificate}from'./certificate.mjs';
const tests=[
 ['รหัสสองตัว คือ ก.ข. ให้แยก','ก.ข.','code'],
 ['ค.ง. คือ รหัสสองตัว โปรดอ่านแยก','ค.ง.','code'],
 ['รหัสสามตัว คือ ค.ง. ให้แยก','ค.ง.','native'],
 ['ชื่อย่อ คือ ค.ง. ให้แยก','ค.ง.','native'],
 ['ตัวเลือกสองข้อ คือ ค.ง. ให้แยก','ค.ง.','native'],
 ['ตัวอักษรสองตัว คือ ค.ง. ให้แยกจุด','ค.ง.','symbol'],
 ['ตัวอักษรสองตัว คือ ค.ง. ให้อ่านแยก','ค.ง.','native'],
 ['รหัสสองตัว คือ ต.ฎ. วันนี้มีประชุมแล้วจึงให้แยก','ต.ฎ.','native'],
 ['รหัสสองตัว คือ ต.ฎ. ให้แยก','ต.ฎ.','code'],
 ['รหัสสองตัว คือ ต.ฎ. xให้แยก','ต.ฎ.','native']
];
for(const [t,c,w] of tests){const a=t.indexOf(c),b=a+c.length,edges=new Set(Array.from({length:t.length+1},(_,i)=>i)),k=c.match(/\./g).length,v=typedCertificate(t,a,b,k,edges).kind;if(v!==w)throw Error('branch smoke '+v+' '+w)}
fs.writeFileSync('smoke-aggregate.json',JSON.stringify({branches:tests.length,passed:true,scope:'fabricated syntax assertions only, no accuracy claim'})+'\n');
