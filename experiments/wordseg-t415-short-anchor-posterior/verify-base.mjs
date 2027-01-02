import fs from 'node:fs';import {unpackWeights} from '../T393-adjacent-word-compatibility/unpack8.mjs';
const P='../T342-seed-soup';let bytes=0;
for(let k=0;k<3;k++){const name='rounded-new-f'+k;const a=unpackWeights(fs.readFileSync(P+'/packages/'+name+'/weights.rans')),b=fs.readFileSync(P+'/'+name+'-weights-private.bin');if(!Buffer.from(a.buffer).equals(b))throw Error('native base packed mismatch');bytes+=a.length;const c=JSON.parse(fs.readFileSync(P+'/packages/'+name+'/result.json')),d=JSON.parse(fs.readFileSync(P+'/'+name+'-config.json'));for(const key of ['scale','bias','threshold'])if(c[key]!==d[key])throw Error('base config mismatch')}
console.log(JSON.stringify({packedWeightsByteExact:bytes,configs:3,noScoring:true}));
