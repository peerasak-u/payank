import fs from'node:fs';import readline from'node:readline';import crypto from'node:crypto';
const R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';
const {runs}=await import(R+'/arena-t25-nodict-contrast/package/base/syllable-features.mjs'),{features}=await import(R+'/arena-t26-lexical-dropout/features.mjs');
const src=['../payank-t121-active-growth/clean-train-private.jsonl','../payank-t157-natural-train/train-new-private.jsonl'];
const prior=fs.readFileSync('../payank-t170-social-budget/new-private.u32'),fold=JSON.parse(fs.readFileSync('row-folds-private.json'));
let k=0,i=0,counts=[0,0,0],a=[];const cuts=a=>{let i=0,s=new Set;for(const x of a){i+=x.length;s.add(i)}return s};
for(let si=0;si<src.length;si++){
 for await(const line of readline.createInterface({input:fs.createReadStream(src[si]),crlfDelay:Infinity})){
 if(!line.trim())continue;let r=JSON.parse(line);if(r.partition!=='train')throw Error('not train');
 const id=fold[i++],s=cuts(r.tokens),l=cuts(r.longTokens),egc=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(r.text)].map(x=>x.index));
 const mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const q of runs(r.text))if(q.thai)for(const{t,f}of features(q.text)){
  const at=q.start+t;if(mask.has(at)||(si===1&&!egc.has(at)))continue;
  if(prior.readUInt32LE(k*172)!==+s.has(at)||prior.readUInt32LE(k*172+4)!==+l.has(at))throw Error('label mismatch '+k);
  for(let j=0;j<41;j++)if(prior.readUInt32LE(k*172+8+j*4)!==(f[j]>>>0))throw Error('feature mismatch '+k);
  a.push(id);k++;counts[id]++;
 }
 }
 if(k!==[324916,357594][si])throw Error('source size '+k);
}
if(i!==fold.length||prior.length!==375138*172)throw Error('size');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');if(hash(prior)!=='b88551e1546fff3956e0ce5f3811135c2c546baeb0cb23a5fffc29f18148d497')throw Error('matrix sha');
const bb=Buffer.from(a);fs.writeFileSync('folds-private.u8',bb);fs.writeFileSync('fold-aggregate.json',JSON.stringify({matrixSHA256:hash(prior),foldSHA256:hash(bb),exactMatchedPositions:k,counts,trainCounts:counts.map(n=>k-n),teacherUpdates:counts.map(n=>2*(k-n)),studentUpdates:375138*4},null,2)+'\n');console.log(k,counts);
