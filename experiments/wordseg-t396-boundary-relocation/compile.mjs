import fs from 'node:fs';
const lines=fs.readFileSync('authored-private.tsv','utf8').trimEnd().split('\n'),raw=[],authors=[],meta=[];
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
let counts={wholeCandidates:0,relocation:0,long:0,highPairs:0,highLong:0,highRelocation:0};
for(let i=0;i<lines.length;i++){
 const [confidence,...forms]=lines[i].split('\t');let rows=[];
 for(let j=0;j<2;j++){
  const m=forms[j].match(/^(.*?)\{(.+?)\}(.*)$/u);if(!m)throw Error('markup '+i);
  const [all,before,focus,after]=m,tokens=(before+focus+after).split('|'),text=tokens.join('');
  const start=before.replaceAll('|','').length,target=focus.replaceAll('|',''),end=start+target.length,id='T396A-'+String(i+1).padStart(3,'0')+(j?'B':'A');
  if(tokens.some(x=>!x||(/\s/.test(x)&&!/^[\s]+$/.test(x))))throw Error('token '+id+' '+JSON.stringify(tokens));
  const safe=new Set([...seg.segment(text)].map(x=>x.index));let p=0,cuts=[],fullCuts=[];
  for(const t of tokens){p+=t.length;if(p===text.length)break;if(!safe.has(p)||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(text[p])||/[เแโใไ]/.test(text[p-1]))throw Error('unsafe '+id+' '+p);fullCuts.push(p);if(p>start&&p<end)cuts.push(p-start);}
  if(!fullCuts.includes(start)||!fullCuts.includes(end))throw Error('flanks '+id);
  rows.push({id,text,tokens,target,start,end,cuts,focusTokens:focus.split('|')});
 }
 const [a,b]=rows;
 if(a.target!==b.target)throw Error('pair '+i+' '+a.target+' / '+b.target);
 const onlyA=a.cuts.filter(x=>!b.cuts.includes(x)),onlyB=b.cuts.filter(x=>!a.cuts.includes(x));
 if(!onlyA.length&&!onlyB.length)throw Error('unchanged '+i);
 const relocation=onlyA.length===onlyB.length&&onlyA.length>0, long=a.target.length>=7&&[...a.focusTokens,...b.focusTokens].some(x=>x.length>=7);
 counts.wholeCandidates+=!relocation;counts.relocation+=relocation;counts.long+=long;counts.highPairs+=confidence==='high';counts.highLong+=confidence==='high'&&long;counts.highRelocation+=confidence==='high'&&relocation;
 for(const r of rows){
  const uncertaintyPositions=confidence==='uncertain'?[...onlyA,...onlyB].map(x=>r.start+x).sort((a,b)=>a-b):[];
  raw.push({id:r.id,text:r.text});authors.push({id:r.id,shortTokens:r.tokens,confidence,uncertaintyPositions});
  meta.push({id:r.id,pairFamily:'T396A-'+String(i+1).padStart(3,'0'),targetStartUTF16:r.start,targetEndUTF16:r.end,targetCutsRelativeUTF16:r.cuts,flankOffsetsUTF16:[r.start,r.end],flankExpected:[1,1],equalCountRelocation:relocation,longAffected:long,confidence,uncertaintyPositions});
 }
}
if(raw.length!==80||new Set(raw.map(x=>x.text)).size!==80)throw Error('counts');
const write=(name,x)=>fs.writeFileSync(name,x.map(y=>JSON.stringify(y)).join('\n')+'\n');
write('raw-private.jsonl',raw);write('author-short-private.jsonl',authors);write('pair-map-private.jsonl',meta);
const bins=[[],[]];for(let i=0;i<raw.length;i+=2){bins[(i/2)%2].push(raw[i]);bins[1-(i/2)%2].push(raw[i+1]);}
bins.forEach((b,i)=>write('raw-b'+i+'.jsonl',b));
console.log(JSON.stringify({rows:raw.length,pairs:lines.length,...counts,preReviewFeasibilityGatePossible:counts.highPairs>=30&&counts.highLong>=12&&counts.highRelocation>=15,batches:bins.map(x=>x.length)},null,2));
