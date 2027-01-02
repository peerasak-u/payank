import fs from'node:fs';import{validateDualAnnotations}from'../T436-dual-annotation-validator/validator.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),m=J('manifest-private.json'),raw=J('annotation-raw-private.json'),link=new Map(J('annotation-link-private.json').map(x=>[x.id,x])),rev=['rA','rB','rC','rD'].flatMap(k=>fs.readFileSync('review-'+k+'-private.jsonl','utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse));
const v=validateDualAnnotations(m,raw,rev);if(!v.aggregate.structuralValid||!v.privateResults)throw Error('structural fail '+JSON.stringify(v.aggregate));
const rows=v.privateResults.strictTrain.map(r=>({...r,...link.get(r.id)})),roots=new Set(rows.map(r=>r.root)),regs={};for(const r of rows)regs[r.register]=(regs[r.register]||0)+1;
const pass=rows.length>=160&&roots.size>=60&&Object.keys(regs).length===12&&Object.values(regs).every(x=>x>=8);
const receipt={scope:'strict dual AI-reviewed synthetic train-only, no external certification',validator:v.aggregate,strictRows:rows.length,strictRoots:roots.size,registers:regs,strictTrustedPositions:rows.reduce((n,r)=>n+r.trustedPositions.length,0),pass};
fs.writeFileSync('annotation-aggregate.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});fs.writeFileSync('annotation-results-private.json',JSON.stringify(v.privateResults)+'\n',{flag:'wx'});
if(pass)fs.writeFileSync('strict-train-private.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});
console.log(receipt)
