import fs from'node:fs';import crypto from'node:crypto';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),rs=fs.readFileSync('frozen-raw-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),gate=J('raw-final-aggregate.json');
if(!gate.pass||rs.length!==gate.retained)throw Error('raw gate');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),seg=new Intl.Segmenter('th',{granularity:'grapheme'}),rev=['rA','rB','rC','rD'],packs=Object.fromEntries(rev.map(x=>[x,[]])),rows=[],raw=[],link=[];let legal=0,unsafe=0;
for(const r of rs){
 const id='q'+sha('T456-blind:'+r.id).slice(0,24),safe=new Set([...seg.segment(r.text)].map(x=>x.index).filter(at=>at>0&&at<r.text.length&&!/[เแโใไ]/u.test(r.text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(r.text[at])&&!(/\s/u.test(r.text[at-1])&&/\s/u.test(r.text[at])))),learn=[];
 for(const run of runs(r.text))if(run.thai)for(const{t}of features(run.text)){const at=run.start+t;legal++;if(!safe.has(at)){unsafe++;continue;}learn.push(at)}
 if(learn.some((v,i)=>i>0&&v<=learn[i-1]))throw Error('geometry');
 let ids=rev.filter(k=>k!=='r'+r.author);if(ids.length!==3)throw Error('author');
 const item={id,text:r.text};raw.push(item);link.push({id,oldId:r.id,root:r.root,register:r.register,author:r.author});rows.push({id,textSha256:sha(r.text),reviewerIds:ids,learnablePositions:learn});for(const k of ids)packs[k].push(item);
}
if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('id collision');
for(const[k,p]of Object.entries(packs)){p.sort((a,b)=>sha('T456-rank:'+k+':'+a.id).localeCompare(sha('T456-rank:'+k+':'+b.id)));fs.writeFileSync('blind-'+k+'-private.jsonl',p.map(x=>JSON.stringify(x)).join('\n')+'\n',{flag:'wx'});}
const manifest={schemaVersion:'T456-short-triple-v1',allocationKey:'T456-fresh-short-only-v1',frozenBeforeReview:true,reviewerIds:rev,rows,role:'TRAIN',rawOverlapVetoSealed:true};
fs.writeFileSync('manifest-private.json',JSON.stringify(manifest)+'\n',{flag:'wx'});fs.writeFileSync('annotation-raw-private.json',JSON.stringify(raw)+'\n',{flag:'wx'});fs.writeFileSync('annotation-link-private.json',JSON.stringify(link)+'\n',{flag:'wx'});
const receipt={rows:rows.length,reviewerCounts:Object.fromEntries(Object.entries(packs).map(([k,v])=>[k,v.length])),nativeLegal:legal,excludedUnsafe:unsafe,nativeSafe:legal-unsafe,shortOnly:true,localizedMaskPolicy:true};
fs.writeFileSync('annotation-readiness-aggregate.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});console.log(receipt)
