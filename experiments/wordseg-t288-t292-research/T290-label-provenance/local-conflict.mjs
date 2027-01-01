import fs from 'node:fs';import readline from 'node:readline';
const {runs}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs'),{features}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs');
const p='../rebuild/',raw=fs.readFileSync(p+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(p+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(p+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(p+'row-counts-private.json')),F=fs.readFileSync(p+'folds-private.u8');
const widths=[5,8,12],maps=widths.map(()=>[0,1,2].map(()=>new Map()));
function cuts(a){let i=0,s=new Set([0]);for(const x of a){i+=x.length;s.add(i)}return s}
let row=0,idx=0;
for await(const line of readline.createInterface({input:fs.createReadStream(p+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const q of runs(r.text)){if(!q.thai)continue;for(const{t,f}of features(q.text)){const at=q.start+t;if(mask.has(at))continue;if(F[idx]!==RF[row]||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('feature');
 for(let w=0;w<widths.length;w++){const n=widths[w],map=maps[w][RF[row]],key=r.text.slice(Math.max(0,at-n),at)+'\0'+r.text.slice(at,at+n);let v=map.get(key);if(!v)map.set(key,v=[[],[]]);v[+S.has(at)].push([roots[row],idx]);}
 idx++;}}
 if(idx-start!==RN[row++])throw Error('rows');
}
if(idx!==F.length)throw Error('coverage')
const result=widths.map((width,w)=>({width,folds:maps[w].map((m,fold)=>{let keys=0,positions=0,n0=0,n1=0;for(const [key,[a,b]]of m){if(!a.length||!b.length)continue;if(!a.some(([x])=>b.some(([y])=>x!==y)))continue;keys++;positions+=a.length+b.length;n0+=a.length;n1+=b.length;}
return {fold,contexts:m.size,conflictingContexts:keys,affectedPositions:positions,label0:n0,label1:n1}})}))
fs.writeFileSync('local-conflict-aggregate.json',JSON.stringify({scope:'Exact raw context windows in trusted train-only original group fold, distinct roots and differing S labels. No automatic relabel.',result},null,2)+'\n');console.log(JSON.stringify(result))
