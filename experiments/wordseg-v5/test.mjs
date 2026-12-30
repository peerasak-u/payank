import fs from 'node:fs';import assert from 'node:assert/strict';import {load} from './model.mjs';
const id=process.argv[2]||'wide',m=load(id),samples=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));
let max=0;for(const r of samples){const x=Uint16Array.from(r.features.flat()),z=m.logitsFromFeatures(x,r.features.length);assert.equal(z.length,r.logits.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]));}
assert.ok(max<.0002,'logits parity '+max);
for(const s of ['เอกสารฉบับนี้ส่งให้ประชาชนอ่าน','ผู้จัดงานแนะนำวิธีแก้ปัญหา','ตากลม','😀สวัสดีครับ!','', 'ภาษาไทยabc123\tใหม่', 'ทดสอบซ้ำๆ'.repeat(80)]){assert.equal(m.tokenize(s).join(''),s);let pos=0;for(const t of m.segment(s)){assert.equal(t.start,pos);assert.equal(s.slice(t.start,t.end),t.text);pos=t.end}assert.equal(pos,s.length)}
console.log(id,'parity max',max,'lossless passes',m.tokenize('เอกสารฉบับนี้ส่งให้ประชาชนอ่าน'));
