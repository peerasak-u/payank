import fs from 'node:fs';import crypto from 'node:crypto';
const regs={A:['A-household','A-shopping','A-leisure'],B:['B-workplace','B-retail','B-announcement'],C:['C-education','C-culture','C-hobby'],D:['D-news','D-notices','D-narrative']}, all=[],seenId=new Set,seenRoot=new Set,counts={},issues={};
const rank=s=>crypto.createHash('sha256').update('T453-freeze:'+s).digest('hex'),norm=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,'');
for(const [a,expected]of Object.entries(regs)){
 const rows=fs.readFileSync('raw-author-'+a+'-private.jsonl','utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),roots=new Map,regsCount=new Map;
 if(rows.length!==72)throw Error('wrong author count '+a);
 for(const r of rows){
  if(Object.keys(r).sort().join(',')!=='id,register,root,text'||typeof r.text!=='string'||typeof r.id!=='string'||typeof r.root!=='string'||!r.id.startsWith(a+'-')||!r.root.startsWith(a+'-')||!expected.includes(r.register)||seenId.has(r.id))throw Error('schema or ID');
  seenId.add(r.id);let n=roots.get(r.root)||{register:r.register,n:0};if(n.register!==r.register)throw Error('root register mismatch');n.n++;roots.set(r.root,n);regsCount.set(r.register,(regsCount.get(r.register)||0)+1);
  const letters=[...r.text.matchAll(/[\p{L}\p{M}\p{N}]/gu)].map(m=>m[0]),thai=letters.filter(c=>/[\u0e00-\u0e7f]/u.test(c)).length;
  let issue=null;if(r.text.length<40||r.text.length>180)issue='length';else if(!letters.length||thai/letters.length<.6)issue='thai_ratio';else if(/[\u0000-\u001f\u007f|]/u.test(r.text)||r.text!==r.text.trim())issue='format';else if(/https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b|\b0[689]\d[- ]?\d{3}[- ]?\d{4}\b/u.test(r.text))issue='privacy_or_url';
  if(issue)issues[r.id]=issue;
  all.push({...r,author:a,issue});
 }
 if(roots.size!==24||[...roots.values()].some(x=>x.n!==3)||expected.some(z=>regsCount.get(z)!==24||[...roots.values()].filter(v=>v.register===z).length!==8)||[...roots.keys()].some(k=>seenRoot.has(k)))throw Error('author/root geometry');
 for(const k of roots.keys())seenRoot.add(k);counts[a]={rows:rows.length,roots:roots.size,registers:Object.fromEntries(regsCount)};
}
if(all.length!==288||seenRoot.size!==96)throw Error('total geometry');
// Strict duplicates veto in frozen deterministic order; no force filling.
all.sort((a,b)=>rank(a.id).localeCompare(rank(b.id)));const seen=new Set,eligible=[];
for(const r of all){const n=norm(r.text);if(seen.has(n))issues[r.id]='exact_normalized_duplicate';seen.add(n);if(!issues[r.id])eligible.push(r);}
const rec={submitted:all.length,roots:seenRoot.size,byAuthor:counts,autoVetoed:all.length-eligible.length,eligible:eligible.length,duplicateCount:Object.values(issues).filter(x=>x==='exact_normalized_duplicate').length};
fs.writeFileSync('inventory-aggregate.json',JSON.stringify(rec,null,2)+'\n',{flag:'wx'});fs.writeFileSync('inventory-private.jsonl',all.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});fs.writeFileSync('auto-veto-private.json',JSON.stringify(issues)+'\n',{flag:'wx'});
for(const a of Object.keys(regs)){
 const rows=eligible.filter(r=>r.author===a).map(({id,root,register,text})=>({id,root,register,text}));
 fs.writeFileSync('qc-in-'+a+'-private.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});
}
console.log(rec)
