import fs from 'node:fs';
import{unpackWeights}from'../payank-t135-corrected-qat-distill/trimmed/distill-ep2/unpack.mjs';
const read=f=>fs.readFileSync(new URL('../payank-t135-corrected-qat-distill/trimmed/distill-ep2/'+f,import.meta.url));
fs.writeFileSync(new URL('warm.bin',import.meta.url),unpackWeights(read('weights.rans')));
