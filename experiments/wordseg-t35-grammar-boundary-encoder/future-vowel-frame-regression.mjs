/* Known defect demonstration and FUTURE refit contract; not deployed,
 * no changes to frozen T34/T35 models or inference mapping. */
import assert from'node:assert/strict';
import{segment}from'./arms/grammar/base/payank/dist/index.js';
import{sequences}from'./arms/grammar/sequence.mjs';
const futureExactFrameMapping=new Map([['เอาะ','V_BACK_SHORT'],['เอา','V_AU']]);
for(const w of ['เกาะ','เหาะ','เลาะ']){
 const frame=segment(w,{lexicon:false,context:false})[0].analysis?.vowel;
 assert.equal(frame,'เอาะ');assert.equal(futureExactFrameMapping.get(frame),'V_BACK_SHORT');
 assert.ok(sequences(w)[2].includes('V_AU'),'expected known frozen defect: /เอา/ matches เอาะ');
}
assert.equal(futureExactFrameMapping.get('เอา'),'V_AU');
assert.notEqual(futureExactFrameMapping.get('เอา'),futureExactFrameMapping.get('เอาะ'));
console.log('Known frozen defect reproduced; future exact-frame mapping contract: เอาะ→V_BACK_SHORT; เอา→V_AU. A future refit must make this distinction.');
