import assert from 'node:assert/strict';import {load,ids,verify} from './model.mjs';
verify();
const examples=['',' ','ภาษาไทย','สมุดบัญชี📦ส่งถึงแล้ว 12/03/2027','สวัสดีครับ 👨‍👩‍👧‍👦 คุณอยู่ไหน','English中文ไทย café','๕๖๗ ปี 2027\r\n','เอกสารฉบับนี้ส่งให้ประชาชนอ่าน','\u200d\u0000','ภัทรพลกำลังเดินทางไปสกลนคร'];
let n=0;
for(const id of ids){const m=load(id);for(const x of examples){const p=m.predict(x);assert.equal(p.join(''),x);assert.ok(p.every(w=>w.length));if(m.segment){const segments=m.segment(x);let off=0;for(const s of segments){assert.equal(s.start,off);assert.equal(x.slice(s.start,s.end),s.text);off=s.end}assert.equal(off,x.length)}n++}}
console.log(n,'lossless/UTF16 checks passed');
