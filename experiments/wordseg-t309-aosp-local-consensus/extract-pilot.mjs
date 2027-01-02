import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const quarantine=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
const rows=fs.readFileSync('../T305-fresh-data/strict-accepted-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse);
function cuts(a){let n=0;return new Set(a.map(t=>(n+=t.length)))}
const m=[];let r=0;
for(const x of rows){if(quarantine.has(x.id))continue;if(x.tokens.join('')!==x.text||x.longTokens.join('')!==x.text)throw Error('roundtrip');
 const S=cuts(x.tokens),L=cuts(x.longTokens);for(const c of L)if(!S.has(c))throw Error('nest');r++;
 for(const q of runs(x.text))if(q.thai)for(const {t,f} of features(q.text))m.push(+S.has(q.start+t),+L.has(q.start+t),...f.slice(0,41));
}
fs.writeFileSync('pilot-positions-private.u32',Buffer.from(new Uint32Array(m).buffer));console.log('pilot',r,'positions',m.length/43);
