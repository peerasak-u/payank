import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';
const d=new URL('./runtime/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL('./results/runtime-manifest.json',import.meta.url)));let n=0;
for(const [f,h]of Object.entries(m.files)){const b=fs.readFileSync(new URL(f,d));assert.equal(createHash('sha256').update(b).digest('hex'),h,f);n+=b.length}
assert.equal(n,m.runtimeBytes);assert.ok(n<1440000);
const {wordness}=await import(new URL('wordness.mjs',d));
for(const w of ['กระต่าย','บ้าน','ประชาชน','ธรรมชาติ','กตัญญู','คอมพิวเตอร์','ประตู','รถไฟฟ้า','']){const x=wordness(w);assert.equal(x.length,2);assert.ok(x.every(Number.isFinite));assert.deepEqual(wordness(w),x)}
console.log('Verified standalone packed spelling scorer:',n,'bytes');
