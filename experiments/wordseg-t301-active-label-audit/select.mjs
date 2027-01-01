import fs from 'node:fs';import crypto from 'node:crypto';import readline from 'node:readline';
const {runs}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs'),{features}=await import('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs');
const P='../rebuild/',raw=fs.readFileSync(P+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),RF=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),R=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),RN=JSON.parse(fs.readFileSync(P+'row-counts-private.json')),F=fs.readFileSync(P+'folds-private.u8'),marks=fs.readFileSync('../T277-long-gradient-oof/marks-private.u8'),zz=fs.readFileSync('../T298-targeted-active-label-audit/margin-private.f32'),Z=new Float32Array(zz.buffer,zz.byteOffset,zz.length/4);
const oldRoots=new Set(['../T298-targeted-active-label-audit/selection-map-private.jsonl','../T300-active-label-scale/selection-map-private.jsonl'].flatMap(p=>fs.readFileSync(p,'utf8').trim().split('\n').map(x=>JSON.parse(x).root)));const exclude=new Set(fs.readFileSync('../T289-label-conflict-audit/id-map-private.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x).row)),candidates=[0,1,2].map(()=>[[],[]]);let row=0,idx=0;
function cuts(a){let i=0,s=new Set([0]);for(const t of a){i+=t.length;s.add(i)}return s}
for await(const line of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx,S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 for(const q of runs(r.text)){if(!q.thai)continue;for(const{t,f}of features(q.text)){const at=q.start+t;if(mask.has(at))continue;const y=+S.has(at);if(F[idx]!==RF[row]||M[43*idx]!==y||M[43*idx+1]!==+L.has(at))throw Error('label/fold');for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('feature');
 const z=Z[idx];if(!mask.size&&!exclude.has(row)&&!oldRoots.has(R[row])&&((y===0&&marks[idx]&&z>=1.5)||(y===1&&!marks[idx]&&z<=-1.5)))candidates[RF[row]][y].push({text:r.text,targetUTF16:at,row,index:idx,root:R[row],fold:RF[row],originalCut:y,margin:Math.abs(z)});
 idx++;}}
 if(idx-start!==RN[row++])throw Error('row count')
}
if(idx!==F.length||idx!==Z.length)throw Error('positions');
const mp=[],agg=[];
for(let k=0;k<3;k++){
 const [A,B]=candidates[k];for(const a of [A,B])a.sort((x,y)=>y.margin-x.margin||x.index-y.index);const seen=new Set(),chosen=[[],[]],at=[0,0];
 while(chosen[0].length<50||chosen[1].length<50){let progress=false;for(let b=0;b<2;b++){const a=[A,B][b];if(chosen[b].length>=50)continue;while(at[b]<a.length&&seen.has(a[at[b]].root))at[b]++;if(at[b]===a.length)continue;const p=a[at[b]++];seen.add(p.root);chosen[b].push(p);progress=true}if(!progress)break}
 const count=Math.min(chosen[0].length,chosen[1].length);const both=[...chosen[0].slice(0,count),...chosen[1].slice(0,count)];
 both.sort((a,b)=>crypto.createHash('sha256').update('T301-shuffle:'+a.index).digest('hex').localeCompare(crypto.createHash('sha256').update('T301-shuffle:'+b.index).digest('hex')));
 const out=both.map(o=>{const id=crypto.createHash('sha256').update('T301:'+o.index).digest('hex').slice(0,24);mp.push({...o,id});return {id,text:o.text,targetUTF16:o.targetUTF16}});
 fs.writeFileSync('raw-fold'+k+'.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n');agg.push({fold:k,candidates0:A.length,candidates1:B.length,chosenEach:count,selected:out.length,roots:new Set(both.map(r=>r.root)).size})
}
fs.writeFileSync('selection-map-private.jsonl',mp.map(r=>JSON.stringify(r)).join('\n')+'\n');fs.writeFileSync('selection-aggregate.json',JSON.stringify({scope:'Within original fold grouped half-crossfit high-confidence conflicting targets, own training only',rows:row,positions:idx,folds:agg},null,2)+'\n');console.log(agg)
