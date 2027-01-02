import fs from'node:fs';export function validate(infile,outfile,reviewer){
 const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse),a=read(infile),b=read(outfile),m=new Map(a.map(x=>[x.id,x])),seen=new Set;let c={cut:0,join:0,uncertain:0};
 for(const r of b){if(Object.keys(r).sort().join(',')!=='decisions,id,reviewerId'||r.reviewerId!==reviewer||seen.has(r.id)||!m.has(r.id)||r.decisions.length!==4)throw Error('schema or role');
  if(r.decisions.some((v,i)=>Object.keys(v).sort().join(',')!=='label,offset'||v.offset!==m.get(r.id).offsets[i]||!Object.hasOwn(c,v.label)))throw Error('offset or label');
  seen.add(r.id);for(const v of r.decisions)c[v.label]++;
 }if(seen.size!==a.length)throw Error('missing');return {rows:a.length,...c};
}
const reviewer=process.argv[2];if(reviewer)console.log(validate('blind-'+reviewer+'-private.jsonl','review-'+reviewer+'-private.jsonl',reviewer));
