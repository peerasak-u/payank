import fs from 'node:fs';const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),rows=read('../rebuild/v13-private.jsonl'),p=read('../T334-wiki-label-drift/corrections-private.jsonl'),F=fs.readFileSync('../rebuild/folds-private.u8'),counts=JSON.parse(fs.readFileSync('../rebuild/row-counts-private.json'));
const raw=fs.readFileSync('../rebuild/trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4);
const byrow=new Map();for(const x of p){const a=byrow.get(x.oldRow)??[];a.push(x);byrow.set(x.oldRow,a)}
const out=[];let offset=0;
for(let i=0;i<rows.length;i++){let j=offset;offset+=counts[i];if(!byrow.has(i))continue;const r=rows[i],mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);const targets=new Map(byrow.get(i).map(x=>[x.targetUTF16,x]));
for(const q of runs(r.text))if(q.thai)for(const {t,f}of features(q.text)){const at=q.start+t;if(mask.has(at))continue;
 if(targets.has(at)){const x=targets.get(at);if(M[j*43]!==x.oldS||x.newS!==1||x.oldS!==0||!f.slice(0,41).every((z,k)=>z===M[j*43+k+2]))throw Error('identity');out.push({index:j,fold:F[j],old:x.oldS,new:x.newS,row:i,targetUTF16:at});targets.delete(at)}
 j++;
}
if(j!==offset||targets.size)throw Error('coverage');
}
if(out.length!==49||new Set(out.map(x=>x.index)).size!==49)throw Error('count');
fs.writeFileSync('corrections-private.json',JSON.stringify(out));console.log('mapped',out.length)
