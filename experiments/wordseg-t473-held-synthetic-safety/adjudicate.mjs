import fs from'node:fs';import crypto from'node:crypto';import{safeGaps,check}from'./short-review.mjs';import{localMask}from'./mask-short.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),m=J('manifest-private.json'),raw=new Map(J('annotation-raw-private.json').map(r=>[r.id,r.text])),link=new Map(J('annotation-link-private.json').map(r=>[r.id,r])),rev=['rA','rB','rC','rD'],receipts=new Map;
if(m.schemaVersion!=='T473-short-triple-v1'||!m.frozenBeforeReview||!m.rawOverlapVetoSealed||m.role!=='EVAL'||raw.size!==m.rows.length||link.size!==raw.size)throw Error('manifest');
for(const k of rev)for(const r of fs.readFileSync('review-'+k+'-private.jsonl','utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse)){
 if(r.reviewerId!==k||!raw.has(r.id))throw Error('unassigned');let a=receipts.get(r.id)||new Map;if(a.has(k))throw Error('duplicate');a.set(k,r);receipts.set(r.id,a);
}
const result=[],rejected=[],regs={},roots=new Set;let orig=0,trusted=0,strict=0,partial=0,disagreed=0;
for(const row of m.rows){
 const text=raw.get(row.id),l=link.get(row.id),g=safeGaps(text),pos=row.learnablePositions;
 if(crypto.createHash('sha256').update(text).digest('hex')!==row.textSha256||row.reviewerIds.length!==3||new Set(row.reviewerIds).size!==3||row.reviewerIds.includes('r'+l.author)||pos.some((p,i)=>!g.has(p)||(i&&p<=pos[i-1])))throw Error('manifest row');
 const rs=receipts.get(row.id);if(!rs||rs.size!==3||row.reviewerIds.some(k=>!rs.has(k)))throw Error('missing reviewer');
 orig+=pos.length;const stat=regs[l.register]??={rows:0,retainedRows:0,strict:0,partial:0,eligibleGaps:0,trusted:0};stat.rows++;stat.eligibleGaps+=pos.length;
 let a;try{a=row.reviewerIds.map(k=>check(text,rs.get(k)))}catch(e){rejected.push({id:row.id,reason:'invalid-review'});continue;}
 if(a.some(x=>x.unlocalized)){rejected.push({id:row.id,reason:'unlocalized'});continue;}
 const d=new Set;
 for(const p of g){const b=a.map(x=>x.cuts.has(p));if(b.some(x=>x!==b[0]))d.add(p)}
 disagreed+=d.size;
 for(const b of a)for(const p of b.uncertainty)d.add(p);
 let isStrict=d.size===0&&a.every(x=>x.high);
 const mask=localMask(pos,d);
 const known=pos.filter(p=>!mask.has(p)).map(p=>{const v=a.map(x=>x.cuts.has(p));if(v.some(z=>z!==v[0]))throw Error('masked disagreement leak');return {offset:p,S:+v[0]}});
 if(known.length<8||known.length/Math.max(1,pos.length)<.9){rejected.push({id:row.id,reason:'coverage'});continue;}
 const r={id:row.id,text,root:l.root,register:l.register,author:l.author,role:'EVAL',strict:isStrict,trustedPositions:known,maskedPositions:[...mask].sort((a,b)=>a-b),eligibleNative:pos.length};
 if(isStrict){r.shortTokens=rs.get(row.reviewerIds[0]).tokens;strict++;stat.strict++}else{partial++;stat.partial++}
 result.push(r);roots.add(l.root);trusted+=known.length;stat.retainedRows++;stat.trusted+=known.length;
}
if(result.length+rejected.length!==raw.size||strict+partial!==result.length)throw Error('accounting');
const strictAuthor=Object.fromEntries(['A','B','C','D'].map(a=>{let x=result.filter(r=>r.author===a&&r.strict);return[a,{rows:x.length,roots:new Set(x.map(r=>r.root)).size}]}));
const pass=strict>=80&&Object.values(strictAuthor).every(x=>x.rows>=15&&x.roots>=12)&&result.length>=150&&roots.size>=75&&Object.keys(regs).length===12&&Object.values(regs).every(v=>v.retainedRows>=8)&&trusted/orig>=.9;
const agg={scope:'fresh held synthetic SHORT triple local agreement; no training or external cert',schemaVersion:m.schemaVersion,rows:raw.size,admitted:result.length,roots:roots.size,strict,partial,quarantined:rejected.length,reasons:rejected.reduce((o,r)=>(o[r.reason]=(o[r.reason]||0)+1,o),{}),eligibleNative:orig,trusted,coverage:trusted/orig,fullLegalDisagreeCount:disagreed,byRegister:regs,strictAuthor,pass};
fs.writeFileSync('annotation-aggregate.json',JSON.stringify(agg,null,2)+'\n',{flag:'wx'});fs.writeFileSync('annotation-results-private.json',JSON.stringify({result,rejected})+'\n',{flag:'wx'});
if(pass)fs.writeFileSync('short-eval-private.jsonl',result.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});console.log(agg)
