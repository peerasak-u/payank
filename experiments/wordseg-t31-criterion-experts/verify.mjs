import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {tokenize as criterion} from './package/node-loader.mjs';import {tokenize as control} from './control-package/node-loader.mjs';
for(const [dir,p,fn] of [['package','models/frozen.json',criterion],['control-package','models/control-frozen.json',control]]) {
 const cfg=JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));let bytes=0;
 for(const [f,h] of Object.entries(cfg.files)){const b=fs.readFileSync(new URL(dir+'/'+f,import.meta.url));bytes+=b.length;assert.equal(crypto.createHash('sha256').update(b).digest('hex'),h)}
 assert.equal(bytes,cfg.bytes);assert(bytes<=1440000);
 for(const s of ['สวัสดีครับ','หน่วยงานส่งข้อความ','ราคา 49.50 บาท','Café 😊','', 'ปี พ.ศ. 2570'])assert.equal(fn(s).join(''),s);
 console.log('verified',dir,bytes);
}
