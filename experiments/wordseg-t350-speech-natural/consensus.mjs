import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs'),{legal}=await import(R+'base/features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const segmenter=new Intl.Segmenter('th',{granularity:'grapheme'});
const quarantine=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
const provenance=new Map(read('../T347-new-train-source/candidate-provenance-private.jsonl').map(r=>[r.id,r]));
function cutset(text,tokens,egc){
 if(!Array.isArray(tokens)||tokens.some(t=>typeof t!=='string'||!t.length||t.trim()!==''&&t.trim()!==t||t.trim()!==''&&/\s/u.test(t))||tokens.join('')!==text)throw Error('roundtrip/whitespace');
 const out=new Set([0]);let at=0;for(const t of tokens){at+=t.length;if(!egc.has(at)||at!==text.length&&!legal(text,at))throw Error('illegal cut');out.add(at)}return out
}
function normalize(text,r){
 const egc=new Set([...segmenter.segment(text)].map(x=>x.index));egc.add(text.length);
 const S=cutset(text,r.shortTokens,egc);const L=S; // inert surrogate, no LONG annotation
 const u=r.uncertaintyPositions;
 if(!Array.isArray(u)||new Set(u).size!==u.length||u.some(c=>!Number.isInteger(c)||c<=0||c>=text.length||!egc.has(c)))throw Error('uncertainty invalid');
 if(!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('confidence');
 return {S,L,u,unlocalized:r.confidence==='uncertain'&&!u.length}
}
function positions(text){let out=[];for(const q of runs(text))if(q.thai)for(const {t,f}of features(q.text))out.push({at:q.start+t,f});return out}
const accepted=[],newMatrix=[],stats={rows:0,valid:0,quarantinedOverlap:0,unlocalized:0,lowCoverage:0,accepted:0,eligible:0,kept:0,acceptedEligible:0,masked:0,Spositive:0,Lpositive:0,byApp:{},byBlock:{}};
for(let b=0;b<5;b++){
 const raw=read('raw-b'+b+'.jsonl'),a=read('review-b'+b+'a-private.jsonl'),c=read('review-b'+b+'b-private.jsonl');
 const arr=[a,c].map(rr=>{if(rr.length!==raw.length||new Set(rr.map(r=>r.id)).size!==raw.length)throw Error('inventory');return new Map(rr.map(r=>[r.id,r]))});
 for(const r of raw){
  stats.rows++;const A=arr[0].get(r.id),B=arr[1].get(r.id);if(!A||!B)throw Error('id');
  const a=normalize(r.text,A),cb=normalize(r.text,B);stats.valid++;
  if(quarantine.has(r.id)){stats.quarantinedOverlap++;continue}
  if(a.unlocalized||cb.unlocalized){stats.unlocalized++;continue}
  const pos=positions(r.text),gaps=pos.map(p=>p.at),mask=new Set(),unc=[...a.u,...cb.u];
  for(const at of gaps)if(a.S.has(at)!==cb.S.has(at)||a.L.has(at)!==cb.L.has(at))unc.push(at);
  for(const at of unc){const i=gaps.findIndex(g=>g>=at);if(i<0){if(gaps.length)mask.add(gaps.at(-1));continue}for(const j of [i-1,i,i+1])if(j>=0&&j<gaps.length)mask.add(gaps[j]);}
  const keep=pos.filter(p=>!mask.has(p.at));stats.eligible+=pos.length;stats.masked+=mask.size;
  if(keep.length<8||keep.length/pos.length<.6){stats.lowCoverage++;continue}
  const p=provenance.get(r.id);
  if(!p||p.text!==r.text)throw Error('provenance');
  const app=stats.byApp[p.sourceFamily||'lotusdis']??={rows:0,positions:0};app.rows++;app.positions+=keep.length;const bstat=stats.byBlock[p.block]??={rows:0,positions:0};bstat.rows++;bstat.positions+=keep.length;
  stats.accepted++;stats.kept+=keep.length;stats.acceptedEligible+=pos.length;
  for(const {at,f}of keep){if(a.S.has(at)!==cb.S.has(at)||a.L.has(at)!==cb.L.has(at))throw Error('consensus');const s=+a.S.has(at),l=+a.L.has(at);stats.Spositive+=s;stats.Lpositive+=l;newMatrix.push(s,l,...f.slice(0,41))}
  accepted.push({id:r.id,text:r.text,tokens:A.shortTokens,shortOnly:true,maskPositions:[...mask].sort((x,y)=>x-y),shortMaskPositions:[],longMaskPositions:[],source:'T350-speech-short-consensus',partition:'train',sourceGroup:"lotusdis-block-"+p.block,sourceFamily:p.sourceFamily||"lotusdis"});
 }
}
stats.sourceRoots=new Set(accepted.map(x=>x.sourceGroup)).size;stats.gate=stats.accepted>=200&&stats.kept>=4000&&Object.keys(stats.byBlock).length>=18;
fs.writeFileSync('accepted-private.jsonl',accepted.map(x=>JSON.stringify(x)).join('\n')+'\n');
fs.writeFileSync('partial-positions-private.u32',Buffer.from(new Uint32Array(newMatrix).buffer));fs.writeFileSync('consensus-aggregate.json',JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify(stats,null,2));
