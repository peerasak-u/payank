import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';
for(const arm of ['base81','natural-replay','context-replay','natural-rank','context-rank']){
 const d=new URL('./arms/'+arm+'/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL('./results/frozen-'+arm+'.json',import.meta.url)));let n=0;
 for(const [f,h]of Object.entries(m.files)){const b=fs.readFileSync(new URL(f,d));assert.equal(createHash('sha256').update(b).digest('hex'),h,f);n+=b.length}
 assert.equal(n,m.rawBytes);assert.ok(n<=1440000);const {tokenize}=await import(new URL('node-loader.mjs',d));
 for(const t of ['อากาศสดใส','ปลูกดอกไม้','รถไฟฟ้า','AB-25','ตัวเลข 15.5',''])assert.equal(tokenize(t).join(''),t);
 console.log('verified',arm,n,'bytes');
}
