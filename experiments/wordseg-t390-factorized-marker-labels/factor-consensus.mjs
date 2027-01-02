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
 const [freshDir,confirm]=process.argv.slice(2);
 if(confirm!=='sealed-dual-consensus'||!freshDir)throw Error('Run only after root sealed dual-review freeze: node factor-consensus.mjs FRESH_DIR sealed-dual-consensus');
 const old=load('../T389-hybrid-context-consensus','T389'),fresh=load(freshDir,'T392');
 const all=grouping([...old.accepted,...fresh.accepted]),freshRows=all.filter(r=>r.pool==='T392'),freshStats=counts(freshRows),folds=[];
 for(let k=0;k<3;k++){const held=freshRows.filter(r=>r.fold===k),train=all.filter(r=>r.fold!==k),hc=counts(held),tc=counts(train),h=new Set(held.map(r=>r.coarsestGroup));if(train.some(r=>h.has(r.coarsestGroup)))throw Error('group leakage');
  folds.push({fold:k,held:hc,train:tc,pass:hc.pairs>=10&&hc.A0>=8&&hc.A1>=8&&tc.A0>=20&&tc.A1>=20})}
 const gate=freshStats.pairs>=50&&freshStats.A0>=30&&freshStats.A1>=30&&freshStats.A0DistinctCoarsestGroups>=15&&freshStats.A1DistinctCoarsestGroups>=15&&folds.every(x=>x.pass);
 const result={scope:'Train-only dual-reference factorized label audit, no model or eval inputs',oldAudit:old.stats,freshAudit:fresh.stats,freshFactorSupport:freshStats,combinedFactorSupport:counts(all),folds,gate,hardA0Established: freshStats.A0>=30&&freshStats.A0DistinctCoarsestGroups>=15};
 fs.writeFileSync('factor-consensus-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result);
 // Never emit a fit-ready training file if any original prereg minimum fails.
 if(!gate)process.exitCode=2;
 else fs.writeFileSync('factor-consensus-private.jsonl',all.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname))main();
