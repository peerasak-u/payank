// T390 strict factor consensus, prepared before any T392 source/labels exist.
// Importing this module performs no source reads. Run only after root's sealed freeze.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import{legal}from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/features.mjs';
import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
export function validateRef(t,r){
 if(!r||!Array.isArray(r.shortTokens)||r.shortTokens.join('')!==t||r.shortTokens.some(s=>typeof s!=='string'||!s.length||(/\s/u.test(s)&&!/^\s+$/u.test(s))))throw Error('reference roundtrip/whitespace');
 const egc=new Set([...seg.segment(t)].map(x=>x.index));egc.add(t.length);let at=0;const cuts=new Set([0]),spans=new Set();
 for(const x of r.shortTokens){const e=at+x.length;if(!egc.has(e)||e!==t.length&&!legal(t,e))throw Error('illegal token cut');spans.add(at+':'+e);cuts.add(e);at=e}
 const v=r.uncertaintyPositions;if(!Array.isArray(v)||v.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||new Set(v).size!==v.length||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&v.length)throw Error('uncertainty malformed');
 const u=new Set(v);return {cuts,spans,u,unlocalized:r.confidence==='uncertain'&&!u.size};
}
export function agreed(a,b,p){if(a.u.has(p)||b.u.has(p)||a.cuts.has(p)!==b.cuts.has(p))return null;return +a.cuts.has(p)}
export function factorTarget(text,author,reviewer,overlap=false){
 const a=validateRef(text,author),b=validateRef(text,reviewer),s=author.targetStart,e=author.targetEnd,y=+(author.targetWhole===true||author.targetWhole===1||author.targetWhole==='true');
 if(![true,false,1,0,'true','false'].includes(author.targetWhole)||!Number.isInteger(s)||!Number.isInteger(e)||s<0||e>text.length||s>=e)throw Error('target metadata');
 const t=text.slice(s,e),shape=initialSpans(text).some(([x,z])=>x===s&&z===e);
 const parts=t.match(/[ก-ฮ]{1,2}\./gu)||[];if(!shape||parts.join('')!==t)return{eligible:false,reason:'shape'};
 if(overlap||a.unlocalized||b.unlocalized)return{eligible:false,reason:overlap?'overlap':'unlocalized'};
 if(agreed(a,b,s)!==1||agreed(a,b,e)!==1)return{eligible:false,reason:'endpoint'};
 let at=s;const markers=parts.map(x=>{const u=at;at+=x.length;return[u,at]});
 const inter=markers.slice(0,-1).map(x=>({at:x[1],label:agreed(a,b,x[1])}));
 const wholeExact=a.spans.has(s+':'+e)&&b.spans.has(s+':'+e)&&![...a.u,...b.u].some(p=>p>=s&&p<=e);
 const interAll=inter.every(r=>r.label===Number(!y));
 // Only a negative whole-shape context can supervise within-marker attachment.
 const attachment=y?[]:markers.map(([u,v])=>{
   const uncertain=[...a.u,...b.u].some(p=>p>=u&&p<=v);
   const attach=a.spans.has(u+':'+v)&&b.spans.has(u+':'+v);
   const stem=u+':'+(v-1),dot=(v-1)+':'+v;
   const separate=a.spans.has(stem)&&a.spans.has(dot)&&b.spans.has(stem)&&b.spans.has(dot);
   if(attach&&separate)throw Error('impossible exact attachment');
   // This label is a structural exact span agreement, not a reconstructed or inferred label.
   const label=uncertain?null:attach?1:separate?0:null;
   return {start:u,end:v,label};
 });
 return{eligible:true,y,s,e,inter,interAll,wholeExact,attachment};
}
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
function stableMap(arr,n){const m=new Map(arr.map(r=>[r.id,r]));if(m.size!==n||arr.length!==n)throw Error('duplicate/missing '+n);return m}
function load(dir,pool){
 // The caller explicitly checks root freeze; fixed expected files only, no directory search.
 const rows=read(path.join(dir,'candidate-raw-private.jsonl')),author=stableMap(read(path.join(dir,'combined-author-private.jsonl')),rows.length),review=stableMap([0,1,2,3].flatMap(k=>read(path.join(dir,'review-b'+k+'-private.jsonl'))),rows.length);
 const quarantine=new Set(JSON.parse(fs.readFileSync(path.join(dir,'overlap-quarantine-private.json'),'utf8')));
 const unique=new Set(rows.map(r=>r.id));if(unique.size!==rows.length||[...quarantine].some(id=>!unique.has(id)))throw Error('inventory/quarantine mismatch');
 let stats={rows:rows.length,eligible:0,overlap:0,unlocalized:0,endpoint:0,shape:0,interKnown:0,interUnknown:0,interKnownCut:0,interKnownJoin:0,positiveExactWhole:0,negativeAllInterCuts:0,A0:0,A1:0,AUnknown:0,completeFactorPairs:0,completeAllAttachmentKnownPairs:0};
 const families=new Map(),duplicates=new Set(),seen=new Set();
 for(const r of rows){
  if(seen.has(r.text))duplicates.add(r.text);seen.add(r.text);
  const a=author.get(r.id),b=review.get(r.id);if(!a||!b||a.pairFamily==null||a.cohort==null)throw Error('missing family metadata');
  const f=factorTarget(r.text,a,b,quarantine.has(r.id)),fam=pool+':'+a.cohort+':'+a.pairFamily;
  const pair=families.get(fam)??[];pair.push({id:r.id,text:r.text,pool,group:fam,authorTargetWhole:+(a.targetWhole===true||a.targetWhole===1||a.targetWhole==='true'),metaLinked:a.templateFamily??a.sourceRoot??null,f});families.set(fam,pair);
  if(!f.eligible){stats[f.reason]++;continue}stats.eligible++;
  for(const x of f.inter){stats.interKnown+=x.label!==null;stats.interUnknown+=x.label===null;stats.interKnownCut+=x.label===1;stats.interKnownJoin+=x.label===0}
  stats.positiveExactWhole+=f.y&&f.wholeExact;stats.negativeAllInterCuts+=!f.y&&f.interAll;
  for(const x of f.attachment)stats[x.label===null?'AUnknown':x.label?'A1':'A0']++;
 }
 if(duplicates.size)throw Error('duplicate raw within sealed cohort');
 const accepted=[];
 for(const [fam,pair]of families){
  if(pair.length!==2||pair[0].authorTargetWhole===pair[1].authorTargetWhole)throw Error('not complete pair '+pool);
  const p=pair.find(x=>x.authorTargetWhole),n=pair.find(x=>!x.authorTargetWhole);
  if(!p.f.eligible||!n.f.eligible||!p.f.wholeExact||!p.f.interAll||!n.f.interAll)continue;
  if(p.text.slice(p.f.s,p.f.e)!==n.text.slice(n.f.s,n.f.e))throw Error('pair shape identity mismatch');
  stats.completeFactorPairs++;stats.completeAllAttachmentKnownPairs+=n.f.attachment.every(x=>x.label!==null);
  accepted.push(p,n)
 }
 return{stats,accepted};
}
function grouping(rows){
 const parent=new Map(),byCode=new Map(),linked=new Map(),seen=new Set();
 function find(a){let b=parent.get(a);if(a!==b){b=find(b);parent.set(a,b)}return b}
 function union(a,b){a=find(a);b=find(b);if(a!==b){if(a>b)[a,b]=[b,a];parent.set(b,a)}}
 for(const r of rows){
  if(seen.has(r.text))throw Error('cross-pool duplicate raw');seen.add(r.text);
  if(!parent.has(r.group))parent.set(r.group,r.group);
  const code=r.text.slice(r.f.s,r.f.e);if(byCode.has(code))union(r.group,byCode.get(code));else byCode.set(code,r.group);
  if(r.metaLinked!==null){const m=r.pool+':'+r.metaLinked;if(linked.has(m))union(r.group,linked.get(m));else linked.set(m,r.group)}
 }
 function idx(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T390-factor-family-v1:'+id).digest('hex'))%3n)}
 return rows.map(r=>({...r,coarsestGroup:find(r.group),fold:idx(find(r.group))}));
}
function units(rows,v){return rows.flatMap(r=>r.f.attachment.filter(x=>x.label===v).map(x=>({group:r.coarsestGroup,pairedFamily:r.group})))}
function counts(rows){const n0=units(rows,0),n1=units(rows,1);return{rows:rows.length,pairs:rows.length/2,A0:n0.length,A1:n1.length,AUnknown:units(rows,null).length,A0DistinctFamilies:new Set(n0.map(x=>x.pairedFamily)).size,A1DistinctFamilies:new Set(n1.map(x=>x.pairedFamily)).size,A0DistinctCoarsestGroups:new Set(n0.map(x=>x.group)).size,A1DistinctCoarsestGroups:new Set(n1.map(x=>x.group)).size}}
function main(){
 const [newDir,confirm]=process.argv.slice(2);
 if(confirm!=='sealed-extension-dual-consensus'||!newDir)throw Error('Run only after root sealed T394 dual-review freeze');
 const pins=JSON.parse(fs.readFileSync('prior-freeze-private.json','utf8'));for(const [f,h]of Object.entries(pins))if(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==h)throw Error('prior frozen file changed');
 const old=load('../T389-hybrid-context-consensus','T389'),prior=load('../T392-factor-consensus','T392'),fresh=load(newDir,'T394');
 const original=grouping([...old.accepted,...prior.accepted]),actual=grouping([...old.accepted,...prior.accepted,...fresh.accepted]);
 const p=Object.fromEntries(original.map(r=>[r.pool+':'+r.id,r.fold]));const priorMoved=actual.filter(r=>r.pool!=='T394'&&r.fold!==p[r.pool+':'+r.id]).length;
 const freshRows=actual.filter(r=>r.pool!=='T389'),ext=actual.filter(r=>r.pool==='T394'),extStats=counts(ext),priorGroups=new Set(actual.filter(r=>r.pool!=='T394').map(r=>r.coarsestGroup));
 const newA1=units(ext,1).filter(x=>!priorGroups.has(x.group)),newA1Groups=new Set(newA1.map(x=>x.group)).size;
 const extGate=extStats.A1>=30&&newA1Groups>=15;
 const freshStats=counts(freshRows),folds=[];
 for(let k=0;k<3;k++){
  const held=freshRows.filter(r=>r.fold===k),train=actual.filter(r=>r.fold!==k),hc=counts(held),tc=counts(train),h=new Set(held.map(r=>r.coarsestGroup));if(train.some(r=>h.has(r.coarsestGroup)))throw Error('group leakage');
  folds.push({fold:k,held:hc,train:tc,priorHeldPairs:held.filter(r=>r.pool==='T392').length/2,extensionHeldPairs:held.filter(r=>r.pool==='T394').length/2,pass:hc.pairs>=10&&hc.A0>=8&&hc.A1>=8&&tc.A0>=20&&tc.A1>=20})
 }
 const combinedGate=freshStats.pairs>=50&&freshStats.A0>=30&&freshStats.A1>=30&&freshStats.A0DistinctCoarsestGroups>=15&&freshStats.A1DistinctCoarsestGroups>=15&&folds.every(x=>x.pass),gate=extGate&&combinedGate;
 const result={scope:'Prospective T394 support extension training-only; prior T390 failure unchanged, no model inputs',priorImmutableVerified:true,priorFoldRowsMovedOnlyByCoarsening:priorMoved,oldAudit:old.stats,priorFreshAudit:prior.stats,extensionAudit:fresh.stats,extensionFactorSupport:extStats,newA1DistinctCoarsestGroups:newA1Groups,newA1UnitsInExclusiveGroups:newA1.length,extensionGate:extGate,combinedFreshFactorSupport:freshStats,combinedWithOldSupport:counts(actual),folds,combinedGate,gate};
 fs.writeFileSync('combined-consensus-aggregate.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(result);
 if(!gate)process.exitCode=2;
 else fs.writeFileSync('combined-consensus-private.jsonl',actual.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname))main();
