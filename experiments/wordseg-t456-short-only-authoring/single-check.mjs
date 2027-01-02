import fs from'node:fs';import{check}from'./short-review.mjs';
const[rev]=process.argv.slice(2);if(!['rA','rB','rC','rD'].includes(rev))throw Error('reviewer');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),raw=read('blind-'+rev+'-private.jsonl'),rows=read('review-'+rev+'-private.jsonl'),input=new Map(raw.map(r=>[r.id,r.text])),seen=new Set;let bad=[],uncertain=0;
for(const r of rows){if(seen.has(r.id)||!input.has(r.id)||r.reviewerId!==rev)throw Error('id/role');seen.add(r.id);
 try{const a=check(input.get(r.id),r);uncertain+=+!a.high}catch(e){bad.push({id:r.id,error:e.message})}}
if(seen.size!==input.size)throw Error('missing IDs');console.log(JSON.stringify({rows:rows.length,uncertain,bad}));if(bad.length)process.exit(2)
