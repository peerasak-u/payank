import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{tokenize}from'./package/node-loader.mjs';
const m=JSON.parse(fs.readFileSync(new URL('./models/frozen.json',import.meta.url)));let n=0;
for(const [f,h]of Object.entries(m.files)){const b=fs.readFileSync(new URL('./package/'+f,import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),h,f);n+=b.length}
assert.equal(n,m.rawBytes);assert.ok(n<=1440000);for(const t of ['อากาศสดใส','ปลูกดอกไม้','รถไฟฟ้า','AB-25','ตัวเลข 15.5','']){assert.equal(tokenize(t).join(''),t)}
console.log('Verified',n,'bytes and round-trip invariants');
