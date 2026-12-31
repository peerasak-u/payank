import fs from 'node:fs';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
for(const arm of ['replay69','contrast69','contrastmask69']){
 const m=JSON.parse(fs.readFileSync(new URL('./models/frozen-'+arm+'.json',import.meta.url)));let n=0;
 for(const [f,h]of Object.entries(m.files)){const b=fs.readFileSync(new URL('./package-'+arm+'/'+f,import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),h,f);n+=b.length}
 assert.equal(n,m.rawBytes);assert.ok(n<=1440000);
 const{tokenize}=await import('./package-'+arm+'/node-loader.mjs');for(const t of ['ท้องฟ้าสดใส','พระองค์ทรงอ่านหนังสือ','ฉันกำค้อนแน่น','ร้านกาแฟเปิดใหม่','AB-25',''])assert.equal(tokenize(t).join(''),t);
 console.log(arm,'verified',n,'bytes and lossless round-trip');
}
