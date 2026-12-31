import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tokenize } from './package/node-loader.mjs';
const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url)));
let bytes=0;
for (const [path, hash] of Object.entries(manifest.files)) {
  const data=readFileSync(new URL('./package/'+path, import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,path);
  bytes+=data.length;
}
assert.equal(bytes,manifest.rawBytes);
assert.ok(bytes<=1440000);
for (const input of ['วันนี้อากาศดี','กาแฟอุ่น','สมุดสีเขียว','ABC123','']) {
  const out=tokenize(input);
  assert.ok(Array.isArray(out));
  assert.equal(out.join(''),input);
}
console.log('Verified',bytes,'bytes and smoke invariants');
