import assert from 'node:assert/strict';import {load,ids,verify,predictAll} from './model.mjs';
verify();
const models=ids.filter(x=>!['v2','intl'].includes(x)).map(load),examples=['','ภาษาไทย','เอกสารฉบับนี้ส่งให้ประชาชนอ่าน','คุณฟ้าครามได้รับรางวัลแล้ว','เด็กยกกล่องขึ้นรถ','Englishไทย 中文 café','📦สวัสดี 12/03/2027','ครอบครัว👨‍👩‍👧‍👦วันนี้','๕๖๗ ปี\r\n2027','  \u0000 '];
for(const t of examples){const all=predictAll(t,models);for(const m of models){const p=m.predict(t);assert.equal(p.join(''),t);assert.deepEqual(all[m.id],p);let off=0;for(const r of m.segment(t)){assert.equal(r.start,off);assert.equal(t.slice(r.start,r.end),r.text);off=r.end}assert.equal(off,t.length)}}
console.log(examples.length*models.length,'lossless, shared-prediction and UTF-16 tests passed')
