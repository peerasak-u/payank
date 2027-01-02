import fs from 'node:fs';import{features}from '../T371-context-initial-gate/features.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{reachable}from './route.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),items=read('eligible-exact-private.jsonl'),mapping=JSON.parse(fs.readFileSync('../T373-paired-marker-margin/pair-folds-private.json'));
const rows=read('../rebuild/v13-private.jsonl'),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),root=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
function key(r){return r.pool+':'+r.cohort+':'+r.pairFamily}
function has(t,a,b){let at=0;for(const x of t){if(at===a&&at+x.length===b)return true;at+=x.length}return false}
function model(k){const p='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(p+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(p+'-config.json'));return createModel(cfg,new Int8Array(b.buffer,b.byteOffset,b.length))}
const out=[];
for(let k=0;k<3;k++){
 const M=model(k),pairs=new Map(),trainRows=[];
 for(const r of items){if(mapping[key(r)]===k)continue;const z=trace(M,r.text),whole=has(z.tokens,r.targetStart,r.targetEnd),y=+r.targetWhole,can=reachable(z,r.text,r.targetStart,r.targetEnd);
  const rs=pairs.get(key(r))??[];rs.push({r,error:can&&whole!==!!y,can});pairs.set(key(r),rs)
 }
 let selected=0,errPos=0,errNeg=0,byPool={T370:0,T374:0};
 for(const [group,pair]of pairs){if(pair.length!==2)throw Error('linked pair');if(!pair.every(x=>x.can)||!pair.some(x=>x.error))continue;selected++;byPool[pair[0].r.pool]++;
  for(const {r,error}of pair){const y=+r.targetWhole;if(error){if(y)errPos++;else errNeg++}
   trainRows.push({domain:'contrast',group,y,features:[...features(r.text,r.targetStart,r.targetEnd)]});
  }
 }
 let old=0;const oldRoots=new Set();
 for(let i=0;i<rows.length;i++){if(fold[i]===k)continue;const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
  for(const [a,b]of initialSpans(r.text)){if(!has(r.tokens,a,b))throw Error('old eligibility');const z=trace(M,r.text);if(!reachable(z,r.text,a,b))continue;
   old++;oldRoots.add(String(root[i]));trainRows.push({domain:'old',group:String(root[i]),y:1,features:[...features(r.text,a,b)]});
  }
 }
 const held=items.filter(r=>mapping[key(r)]===k),heldPairs=held.length/2,heldByPool={T370:held.filter(r=>r.pool==='T370').length/2,T374:held.filter(r=>r.pool==='T374').length/2},heldBaseFP=held.filter(r=>!r.targetWhole&&has(trace(M,r.text).tokens,r.targetStart,r.targetEnd)).length;
 const pass=selected>=35&&heldPairs>=12&&Object.values(heldByPool).every(x=>x>=8)&&heldBaseFP>=8;
 out.push({fold:k,availableTrainPairs:pairs.size,selectedTrainPairs:selected,selectedByPool:byPool,positiveReachableErrors:errPos,negativeReachableErrors:errNeg,oldPositive:old,oldRoots:oldRoots.size,heldPairs,heldByPool,heldBaseFP,pass});
 fs.writeFileSync('fold'+k+'-train-private.jsonl',trainRows.map(x=>JSON.stringify(x)).join('\n')+'\n')
}
const agg={folds:out,gate:out.every(r=>r.pass)};fs.writeFileSync('prepare-aggregate.json',JSON.stringify(agg,null,2)+'\n');console.log(agg)
