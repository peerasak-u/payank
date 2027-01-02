import fs from'node:fs';import{validate}from'./single-check.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse),m=J('manifest-private.json'),rev=['rA','rB','rC','rD'],receipts=new Map;
if(m.role!=='EVAL'||!m.frozenBeforeReview)throw Error('manifest');
for(const k of rev){console.log(validate('blind-'+k+'-private.jsonl','review-'+k+'-private.jsonl',k));for(const r of read('review-'+k+'-private.jsonl')){const a=receipts.get(r.id)??{};if(a[k])throw Error('duplicate');a[k]=r.decisions;receipts.set(r.id,a)}}
let q=0,cut=0,join=0,unc=0,dis=0,groups={},out=[];
for(const r of m.rows){const a=receipts.get(r.id);if(!a||Object.keys(a).length!==3||r.reviewerIds.some(k=>!a[k]))throw Error('assignment');const v=groups[r.author]??={trusted:0,cut:0,join:0,selected:0};let gold=[];for(let i=0;i<4;i++){const x=r.reviewerIds.map(k=>a[k][i].label);q++;v.selected++;if(x.includes('uncertain')){unc++;continue}if(new Set(x).size!==1){dis++;continue}const label=x[0];if(label==='cut')cut++;else join++;v[label]++;v.trusted++;gold.push({offset:r.offsets[i],S:+(label==='cut')});}out.push({id:r.id,root:r.root,author:r.author,text:r.text,gold});}
const trusted=cut+join,coverage=trusted/q,pass=coverage>=.9&&trusted>=400&&cut>=100&&join>=200&&Object.values(groups).every(v=>v.trusted>=80&&v.cut>=20);
fs.writeFileSync('annotation-aggregate.json',JSON.stringify({selected:q,trusted,cut,join,uncertain:unc,disagreed:dis,coverage,byAuthor:groups,pass},null,2)+'\n',{flag:'wx'});
if(pass)fs.writeFileSync('selected-gold-private.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});console.log({q,trusted,coverage,cut,join,groups,pass});
