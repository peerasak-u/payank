import fs from'node:fs';import crypto from'node:crypto';import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),rs=fs.readFileSync('frozen-raw-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),gate=J('raw-final-aggregate.json');if(!gate.pass||rs.length!==gate.retained)throw Error('raw gate');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),seg=new Intl.Segmenter('th',{granularity:'grapheme'}),rev=['rA','rB','rC','rD'],packs=Object.fromEntries(rev.map(x=>[x,[]])),rows=[];
for(const r of rs){const id='q'+sha('T478-blind:'+r.id).slice(0,24),safe=new Set([...seg.segment(r.text)].map(x=>x.index).filter(at=>at>0&&at<r.text.length&&!/[เแโใไ]/u.test(r.text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(r.text[at])&&!(/\s/u.test(r.text[at-1])&&/\s/u.test(r.text[at])))),legal=[];
 for(const run of runs(r.text))if(run.thai)for(const{t}of features(run.text)){let at=t+run.start;if(safe.has(at))legal.push(at)}
 if(new Set(legal).size!==legal.length||legal.length<4)throw Error('legal support');
 const offsets=legal.sort((a,b)=>sha('T478-gap:'+r.id+':'+a).localeCompare(sha('T478-gap:'+r.id+':'+b))).slice(0,4).sort((a,b)=>a-b);
 const reviewerIds=rev.filter(k=>k!=='r'+r.author),item={id,text:r.text,offsets};rows.push({...item,author:r.author,root:r.root,reviewerIds});for(const k of reviewerIds)packs[k].push(item)
}
for(const[k,p]of Object.entries(packs)){p.sort((a,b)=>sha('T478-rank:'+k+':'+a.id).localeCompare(sha('T478-rank:'+k+':'+b.id)));fs.writeFileSync('blind-'+k+'-private.jsonl',p.map(x=>JSON.stringify(x)).join('\n')+'\n',{flag:'wx'})}
fs.writeFileSync('manifest-private.json',JSON.stringify({role:'EVAL',rows,frozenBeforeReview:true})+'\n',{flag:'wx'});
fs.writeFileSync('annotation-readiness-aggregate.json',JSON.stringify({rows:rows.length,selectedGaps:rows.length*4,reviewerCounts:Object.fromEntries(Object.entries(packs).map(([k,v])=>[k,v.length])),scope:'deterministic label-independent selected gaps'},null,2)+'\n',{flag:'wx'});
