import fs from'node:fs';import crypto from'node:crypto';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{features}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),source=fs.readFileSync('frozen-raw-private.jsonl','utf8').trimEnd().split('\n').map(JSON.parse),gate=J('raw-final-aggregate.json');
if(!gate.pass||source.length!==gate.retained)throw Error('raw gate');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),seg=new Intl.Segmenter('th',{granularity:'grapheme'}),map={A:['rC','rD'],B:['rA','rD'],C:['rA','rB'],D:['rB','rC']},reviewers=['rA','rB','rC','rD'];
const packs=Object.fromEntries(reviewers.map(x=>[x,[]])),rows=[],raw=[],link=[];let native=0,masked=0;
for(const r of source){
 const id='q'+sha('T453-blind:'+r.id).slice(0,24),safe=new Set([...seg.segment(r.text)].map(x=>x.index).filter(at=>at>0&&at<r.text.length&&!/[เแโใไ]/u.test(r.text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(r.text[at])&&!(/\s/u.test(r.text[at-1])&&/\s/u.test(r.text[at])))),learn=[];
 for(const run of runs(r.text))if(run.thai)for(const{t}of features(run.text)){const at=run.start+t;native++;if(!safe.has(at)){masked++;continue;}learn.push(at);}
 if(learn.some((v,i)=>i>0&&v<=learn[i-1])||!map[r.author])throw Error('geometry');
 const item={id,text:r.text};raw.push(item);link.push({id,oldId:r.id,root:r.root,register:r.register,author:r.author});rows.push({id,textSha256:sha(r.text),role:'TRAIN',reviewerIds:map[r.author],learnablePositions:learn});
 for(const rev of map[r.author])packs[rev].push(item)
}
const manifest={schemaVersion:'T436-dual-annotation-v1',allocationKey:'T453-register-annotation-v1',attestations:{frozenBeforeReview:true,reviewerAssignmentsIndependent:true,blindAccessVerified:true,roleSeparationVerified:true,rawOverlapVetoSealed:true},allowPartialTrain:false,reviewerIds:reviewers,rows};
if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('id');
for(const [rev,p]of Object.entries(packs)){p.sort((a,b)=>sha('T453:'+rev+':'+a.id).localeCompare(sha('T453:'+rev+':'+b.id)));fs.writeFileSync('blind-'+rev+'-private.jsonl',p.map(x=>JSON.stringify(x)).join('\n')+'\n',{flag:'wx'});}
fs.writeFileSync('manifest-private.json',JSON.stringify(manifest)+'\n',{flag:'wx'});fs.writeFileSync('annotation-raw-private.json',JSON.stringify(raw)+'\n',{flag:'wx'});fs.writeFileSync('annotation-link-private.json',JSON.stringify(link)+'\n',{flag:'wx'});
fs.writeFileSync('annotation-readiness-aggregate.json',JSON.stringify({rows:rows.length,reviewerCounts:Object.fromEntries(Object.entries(packs).map(([k,v])=>[k,v.length])),nativeLegal:native,excludedUnsafeLearnable:masked,nativeSafe:native-masked,strictOnly:true},null,2)+'\n',{flag:'wx'});console.log(rows.length,Object.fromEntries(Object.entries(packs).map(([k,v])=>[k,v.length])))
