import fs from 'node:fs';import readline from 'node:readline';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8');
const fd=fs.openSync('teacher-runs-private.jsonl','w'),seg=new Intl.Segmenter('th',{granularity:'grapheme'}),counts=[0,0,0],fullCounts=[0,0,0],rowCounts=[0,0,0];let row=0,idx=0,nruns=0;
const rootFold=new Map();
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}return s}
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('nontrain/roundtrip');for(const j of L)if(!S.has(j))throw Error('non-nested');const fold=RF[row];rowCounts[fold]++;if(rootFold.has(roots[row])&&rootFold.get(roots[row])!==fold)throw Error('root fold');rootFold.set(roots[row],fold);
 for(const q of runs(r.text)){if(!q.thai)continue;const egc=new Set([...seg.segment(q.text)].map(x=>x.index)),x=Array.from({length:q.text.length},(_,i)=>q.text.charCodeAt(i)-0xe00),y=x.map(()=>-1),pos=x.map(()=>-1);
 if(x.some(i=>i<=0||i>=96))throw Error('Thai vocab');
 for(const {t,f}of features(q.text)){const at=q.start+t;if(mask.has(at))continue;if(F[idx]!==fold||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('feature');
  fullCounts[fold]++;if(egc.has(t)){pos[t]=idx;y[t]=+S.has(at);counts[fold]++}idx++;
 }
 if(pos.some(j=>j>=0)){fs.writeSync(fd,JSON.stringify({fold,row,x,y,pos})+'\n');nruns++}
 }
 if(idx-start!==RN[row++])throw Error('row count');
}
fs.closeSync(fd);if(idx!==F.length||idx*43!==M.length||row!==RF.length)throw Error('coverage');
const result={scope:'Exact own v13 both-trusted matrix replay; EGC-stable Thai positions contextual only; original group folds',rows:row,runs:nruns,totalPositions:idx,stable:counts.reduce((a,b)=>a+b,0),counts,fullCounts,rowCounts,groups:rootFold.size,excluded:fullCounts.map((n,k)=>n-counts[k])};fs.writeFileSync('extraction-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result);
