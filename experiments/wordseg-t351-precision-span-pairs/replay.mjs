import fs from 'node:fs';
import readline from 'node:readline';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs');
const p='../rebuild/',raw=fs.readFileSync(p+'trusted-features-private.u32'),M=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4),F=fs.readFileSync(p+'folds-private.u8'),RF=JSON.parse(fs.readFileSync(p+'row-folds-private.json')),RN=JSON.parse(fs.readFileSync(p+'row-counts-private.json'));
const n=F.length,local=[0,1,2].map(k=>{let o=0;const ids=new Int32Array(n).fill(-1);for(let i=0;i<n;i++)if(F[i]!==k)ids[i]=o++;const train=fs.readFileSync(p+'fold'+k+'-train-private.u32'),m=new Uint32Array(train.buffer,train.byteOffset,train.length/4);if(m.length!==43*o)throw Error('length');for(let i=0;i<n;i++)if(ids[i]>=0)for(let j=0;j<43;j++)if(m[43*ids[i]+j]!==M[43*i+j])throw Error('complement');return ids});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const spans=[0,1,2].map(()=>Array.from({length:4},()=>[])),agg=spans.map((_,k)=>({fold:k,bins:Array.from({length:4},()=>({eligible:0,invalid:0,empty:0,positions:0,negative:0,positive:0}))}));
const roots=JSON.parse(fs.readFileSync(p+'group-roots-private.json')),groups=new Map;for(let i=0;i<roots.length;i++){if(groups.has(roots[i])&&groups.get(roots[i])!==RF[i])throw Error('root cross fold');groups.set(roots[i],RF[i]);}
function cuts(a){let i=0,s=new Set([0]);for(const x of a){i+=x.length;s.add(i)}return s}
let idx=0,row=0;
for await(const line of readline.createInterface({input:fs.createReadStream(p+'v13-private.jsonl'),crlfDelay:Infinity})){
 if(!line.trim())continue;const r=JSON.parse(line),start=idx;
 if(r.partition!=='train'||r.tokens.join('')!==r.text||r.longTokens.join('')!==r.text)throw Error('row');
 const S=cuts(r.tokens),L=cuts(r.longTokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]);
 let off=0;const words=r.tokens.map(t=>{const a=off,b=off+=t.length;return{a,b,thai:thai.test(t),bin:t.length<=2?0:t.length<=4?1:t.length<=6?2:3}});
 for(const q of runs(r.text)){if(!q.thai)continue;const legal=new Set([q.start,q.end]),trusted=new Map;
  for(const{t,f}of features(q.text)){const at=q.start+t;legal.add(at);if(mask.has(at))continue;if(F[idx]!==RF[row]||M[43*idx]!==+S.has(at)||M[43*idx+1]!==+L.has(at))throw Error('label/fold');for(let j=0;j<41;j++)if(M[43*idx+2+j]!==f[j])throw Error('feature');trusted.set(at,idx++);}
  for(const{a,b,thai,bin}of words){if(!thai||a<q.start||b>q.end)continue;const at=[...legal].filter(x=>x>=a&&x<=b&&x!==q.start&&x!==q.end).sort((x,y)=>x-y);const eligible=legal.has(a)&&legal.has(b)&&at.every(x=>trusted.has(x));
   for(let k=0;k<3;k++){if(k===RF[row])continue;const st=agg[k].bins[bin];if(!eligible){st.invalid++;continue;}st.eligible++;if(!at.length){st.empty++;continue;}
    const z=[];for(const x of at){const i=trusted.get(x),y=+(x===a||x===b);if(y!==M[43*i]||F[i]===k||local[k][i]<0)throw Error('association');z.push(local[k][i]);st.positions++;st.positive+=y;st.negative+=!y}
    spans[k][bin].push({z,row,a,b});
   }
  }
 }
 if(idx-start!==RN[row++])throw Error('row count')
}
if(idx!==n||row!==RF.length)throw Error('coverage');

const inverse=local.map(l=>{let a=[];for(let i=0;i<l.length;i++)if(l[i]>=0)a[l[i]]=i;return a});
const t288=JSON.parse(fs.readFileSync('../T288-dynamic-span-hardness/spans-aggregate.json')).folds;
function shuffle(a,seed){let st=seed>>>0;for(let i=a.length-1;i>=1;i--){st^=st<<13;st^=st>>>17;st^=st<<5;const j=(st>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]]}}
for(let k=0;k<3;k++){
 const bins=spans[k],target=t288[k].eligible-t288[k].empty;if(bins[3].length!==target)throw Error('T288 unchanged long count');
 const long=Math.floor(target/2),short=target-long,quot=[Math.floor(short/3),Math.floor(short/3),Math.floor(short/3),long];for(let i=0;i<short%3;i++)quot[i]++;
 let sampled=[],identity=[],n=0,positions=0,pos=0,neg=0;const st=agg[k];st.target=target;st.selected=[];
 for(let b=0;b<4;b++){let x=bins[b];if(x.length<quot[b])throw Error('insufficient candidates');shuffle(x,28901+k*10+b);
 const picked=x.slice(0,quot[b]);let pp=0,nn=0;for(const v of picked){const {z,row,a,b}=v;identity.push({row,a,b});sampled.push(z.length,...z);n++;positions+=z.length;for(let i of z){ // recover original global index by inverse complement map, created below
    if(inverse[k][i]===undefined)throw Error('inverse');const truth=M[43*inverse[k][i]];pp+=truth;nn+=1-truth;
 }}pos+=pp;neg+=nn;st.selected.push({bin:b,available:x.length,count:picked.length,positive:pp,negative:nn});}
 if(n!==target||pos+neg!==positions)throw Error('quota');st.positions=positions;st.positive=pos;st.negative=neg;
 const raw=Buffer.from(Uint32Array.from(sampled).buffer);if(!raw.equals(fs.readFileSync('../T289-balanced-span-hardness/fold'+k+'-spans-private.u32')))throw Error('exact sample reproduction');fs.writeFileSync('fold'+k+'-identities-private.json',JSON.stringify(identity));
}
fs.writeFileSync('replay-aggregate.json',JSON.stringify({rows:row,positions:idx,groups:groups.size,replayExact:true,outerExcluded:true,folds:agg},null,2)+'\n');console.log(agg.map(({fold,target,selected,positions,positive,negative})=>({fold,target,selected,positions,positive,negative})));
