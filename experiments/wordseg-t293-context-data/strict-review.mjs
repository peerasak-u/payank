import fs from 'node:fs';import {legal} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),authors=new Map(read('author-map-private.jsonl').map(x=>[x.blindID,x])),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function cuts(text,tokens){if(!Array.isArray(tokens)||tokens.some(t=>typeof t!=='string'||!t.length)||tokens.join('')!==text)throw Error('roundtrip');const egc=new Set([...seg.segment(text)].map(q=>q.index));egc.add(text.length);let at=0,out=new Set([0]);for(const t of tokens){at+=t.length;if(!egc.has(at)||at!==text.length&&!legal(text,at))throw Error('illegal');out.add(at)}return out}
const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),result=[],pass=[];
for(let k=0;k<3;k++){let items=read('raw-batch'+k+'.jsonl'),a=new Map(read('review-b'+k+'a-private.jsonl').map(x=>[x.id,x])),b=new Map(read('review-b'+k+'b-private.jsonl').map(x=>[x.id,x]));
 if(items.length!==a.size||a.size!==b.size)throw Error('pack identity');
 const q={batch:k,rows:items.length,valid:0,illegal:0,allHigh:0,exactS:0,exactL:0,strict:0,focus:0,contrast:0};
 for(const r of items){const o=authors.get(r.id),x=a.get(r.id),y=b.get(r.id);if(!o||!x||!y||o.text!==r.text)throw Error('id');
  try{for(const [s,l]of [[o.tokens,o.longTokens],[x.shortTokens,x.longTokens],[y.shortTokens,y.longTokens]]){const S=cuts(r.text,s),L=cuts(r.text,l);for(const z of L)if(!S.has(z))throw Error('nest')}}
  catch(e){q.illegal++;continue}
  q.valid++;const high=x.confidence==='high'&&y.confidence==='high'&&!(x.uncertaintyPositions||[]).length&&!(y.uncertaintyPositions||[]).length,es=eq(o.tokens,x.shortTokens)&&eq(o.tokens,y.shortTokens),el=eq(o.longTokens,x.longTokens)&&eq(o.longTokens,y.longTokens);q.allHigh+=+high;q.exactS+=+es;q.exactL+=+el;
  if(!(high&&es&&el))continue;q.strict++;q[o.focus?'focus':'contrast']++;pass.push(o);
 }
 result.push(q)
}
const focus=pass.filter(x=>x.focus),keys=new Set(focus.flatMap(x=>x.matchKeys)),contrast=pass.filter(x=>!x.focus&&x.matchKeys.some(k=>keys.has(k))),accepted=[...focus,...contrast];
const gate=focus.length>=30&&contrast.length>=10;
const agg={scope:'Original preregistered strict three-way entire-row blind agreement, no post-result relaxation.',batches:result,strictFocus:focus.length,strictMatchedContrast:contrast.length,unmatchedAfterReview:pass.filter(x=>!x.focus).length-contrast.length,gate,accepted:accepted.length};
fs.writeFileSync('review-aggregate.json',JSON.stringify(agg,null,2)+'\n');fs.writeFileSync('strict-accepted-private.jsonl',accepted.map(x=>JSON.stringify({id:x.blindID,text:x.text,tokens:x.tokens,longTokens:x.longTokens,partition:'train',source:'T293-own-context-corpus',focus:x.focus,maskPositions:[],shortMaskPositions:[],longMaskPositions:[]})).join('\n')+'\n');console.log(agg)
