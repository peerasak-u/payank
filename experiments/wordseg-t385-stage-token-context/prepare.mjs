import fs from'node:fs';import{features as local}from '../T371-context-initial-gate/features.mjs';import{features as stage}from './stage-features.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{reachable}from '../T381-marker-premerge-routing/route.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),items=[...read('../T381-marker-premerge-routing/eligible-exact-private.jsonl'),...read('../T383-context-range-consensus/eligible-exact-private.jsonl'),...read('../T387-stage-context-consensus/eligible-exact-private.jsonl')],mapping=JSON.parse(fs.readFileSync('pair-folds-private.json'));
const rows=read('../rebuild/v13-private.jsonl'),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),root=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
function key(r){return r.pool+':'+r.cohort+':'+r.pairFamily}
function has(t,a,b){let at=0;for(const x of t){if(at===a&&at+x.length===b)return true;at+=x.length}return false}
function model(k){const p='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(p+'-weights-private.bin'),cfg=JSON.parse(fs.readFileSync(p+'-config.json'));return createModel(cfg,new Int8Array(b.buffer,b.byteOffset,b.length))}
const out=[];
for(let k=0;k<3;k++){
 const M=model(k),pairs=new Map(),trainRows=[];
 function add(base,text,a,b,pre){const q=[...local(text,a,b)],w=[...stage(text,a,b,pre)];trainRows.push({base,local:q,stage:w})}
 for(const r of items){if(mapping[key(r)].fold===k)continue;const z=trace(M,r.text),whole=has(z.tokens,r.targetStart,r.targetEnd),y=+r.targetWhole,can=reachable(z,r.text,r.targetStart,r.targetEnd);
  const rs=pairs.get(key(r))??[];rs.push({r,error:can&&whole!==!!y,can,pre:z.pre});pairs.set(key(r),rs)
 }
 let selected=0,errPos=0,errNeg=0,byPool={T370:0,T374:0,T383:0,T387:0};
 for(const [pair,rs]of pairs){if(rs.length!==2)throw Error('pair');if(!rs.every(x=>x.can)||!rs.some(x=>x.error))continue;selected++;byPool[rs[0].r.pool]++;
  for(const {r,error,pre}of rs){const y=+r.targetWhole;if(error){if(y)errPos++;else errNeg++}
   add({domain:'contrast',group:mapping[pair].group,y},r.text,r.targetStart,r.targetEnd,pre);
  }
 }
 let old=0;const oldRoots=new Set();
 for(let i=0;i<rows.length;i++){if(fold[i]===k)continue;const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
  for(const [a,b]of initialSpans(r.text)){if(!has(r.tokens,a,b))throw Error('old label');const z=trace(M,r.text);if(!reachable(z,r.text,a,b))continue;
   old++;oldRoots.add(String(root[i]));add({domain:'old',group:String(root[i]),y:1},r.text,a,b,z.pre);
  }
 }
 const held=items.filter(r=>mapping[key(r)].fold===k),heldPairs=held.length/2,heldFresh=held.filter(r=>r.pool==='T387').length/2;
 let heldBaseFP=0,heldFreshFP=0;
 for(const r of held)if(!r.targetWhole&&has(trace(M,r.text).tokens,r.targetStart,r.targetEnd)){heldBaseFP++;heldFreshFP+=r.pool==='T387'}
 const pass=selected>=45&&heldPairs>=20&&heldFresh>=10&&heldBaseFP>=12&&heldFreshFP>=5;
 const groups=new Set(held.map(r=>mapping[key(r)].group));if(trainRows.some(r=>r.base.domain==='contrast'&&groups.has(r.base.group)))throw Error('family leakage');
 out.push({fold:k,availableTrainPairs:pairs.size,selectedTrainPairs:selected,selectedByPool:byPool,positiveReachableErrors:errPos,negativeReachableErrors:errNeg,oldPositive:old,oldRoots:oldRoots.size,heldPairs,heldFresh,heldBaseFP,heldFreshFP,pass});
 for(const mode of ['local','stage'])fs.writeFileSync(mode+'-f'+k+'-train-private.jsonl',trainRows.map(x=>JSON.stringify({...x.base,features:x[mode]})).join('\n')+'\n');
}
const agg={folds:out,gate:out.every(r=>r.pass)};fs.writeFileSync('prepare-aggregate.json',JSON.stringify(agg,null,2)+'\n');console.log(agg);
