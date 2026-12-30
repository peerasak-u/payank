import fs from 'node:fs';import assert from 'node:assert/strict';import {ids,load,verify} from './model.mjs';import {predictAll} from './runtime.mjs';
verify();
const examples=['',' ','เอกสารฉบับนี้ส่งให้ประชาชนอ่าน','คุณฟ้าใสจะเข้าประชุมหลังจากฝนหยุด','ภาษาไทย 📦 12/03/2027','English 中文 ไทย café','ครอบครัว👨‍👩‍👧‍👦 วันนี้','๕๖๗ ปี\r\n2027','  \u0000 ','ข้อความทดสอบยาว'.repeat(70)];
for(const id of ids){
 const m=load(id);let max=0,n=0;
 if(id!=='ensemble')for(const s of JSON.parse(fs.readFileSync('models/'+id+'-parity.json'))){
  const z=m.logitsFromFeatures(Uint16Array.from(s.features.flat()),s.features.length);
  for(let i=0;i<z.length;i++){max=Math.max(max,Math.abs(z[i]-s.logits[i]));n++}
 }
 if(id!=='ensemble'){assert.ok(max<.0002,'Python/JS mismatch '+max);console.log(id,'quantized Python/JS max logit deviation',max,'over',n,'positions');}
 for(const text of examples){const p=m.tokenize(text);assert.equal(p.join(''),text);let i=0;for(const r of m.segment(text)){assert.equal(r.start,i);assert.equal(r.text,text.slice(r.start,r.end));i=r.end}assert.equal(i,text.length)}
}
console.log(ids.length*examples.length,'lossless/UTF16 tests passed')

const a=load('char'),b=load('syllable'),c=load('ensemble');
for(const t of examples){const p=predictAll(t,a,b,c.cfg);for(const m of [a,b,c])assert.deepEqual(p[m.cfg.id],m.tokenize(t))}
console.log('shared prediction parity passed')
