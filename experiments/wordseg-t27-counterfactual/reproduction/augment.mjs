import fs from 'node:fs';
import {segment}from'../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
import {legal}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import{createHash}from'node:crypto';
const [cache]=process.argv.slice(2),read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p));
const R=read('../t23-refine-data/train.jsonl'),P=json('partition-private.json'),prior=json('../arena-t26-lexical-dropout/partition-private.json'),signatures=new Set([...P.groups,...prior.groups].flatMap(x=>x.signatures));
const rng=(()=>{let x=0x12345678;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}})();
function shuffle(x){for(let i=x.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const review=r=>r.qualityReviewed||r.source.startsWith('authored-')||r.source.includes('reviewed');
const good=P.train.filter(i=>review(R[i]));
const corpus=P.train.map(i=>R[i].text).join('|'),shape=s=>Array.from(s,c=>/[ก-ฮ]/u.test(c)?'C':/[เแโใไ]/u.test(c)?'L':/[ัิีึืฺุู]/u.test(c)?'M':/[่้๊๋์ํ็]/u.test(c)?'T':/[ะาำๅ]/u.test(c)?'V':c).join('');
const syllables=s=>segment(s,{lexicon:false,context:false}).map(x=>x.text);
const byShape=new Map,wordSet=new Set;for(const i of good)for(const w of R[i].tokens)if(thai.test(w)&&w.length>=2){wordSet.add(w);for(const sy of syllables(w)){if(sy.length<2||!thai.test(sy))continue;const k=shape(sy);const a=byShape.get(k)||new Set;a.add(sy);byShape.set(k,a)}}
const pools=new Map([...byShape].map(([k,v])=>[k,[...v]])),used=new Set,orig=[],aug=[];let tried=0;
const forbidden=t=>{for(let i=0;i+5<=t.length;i++)if(signatures.has(t.slice(i,i+5)))return true;return false};
for(const i of shuffle(good.slice())){
 if(aug.length>=2400)break;
 const r=R[i],candidates=shuffle(r.tokens.map((w,k)=>({w,k,sy:syllables(w)})).filter(x=>thai.test(x.w)&&x.w.length>=5&&x.w.length<=17&&x.sy.length>=2&&x.sy.join('')===x.w));
 let done=false;
 for(const {w,k,sy}of candidates){
  for(let attempt=0;attempt<20;attempt++){
   tried++;
   const a=sy.slice(),choices=shuffle(a.map((s,j)=>j).filter(j=>(pools.get(shape(a[j]))?.length||0)>=3));
   if(!choices.length)continue;
   const j=choices[0],pool=pools.get(shape(a[j]));a[j]=pool[Math.floor(rng()*pool.length)];
   // Preserve one other syllable; some examples replace two.
   if(choices.length>1&&rng()<.35){const h=choices[1],p=pools.get(shape(a[h]));a[h]=p[Math.floor(rng()*p.length)]}
   const nw=a.join('');if(nw===w||used.has(nw)||wordSet.has(nw)||corpus.includes(nw)||forbidden(nw))continue;
   const ns=syllables(nw);if(ns.length!==sy.length||ns.some((s,j)=>s.length!==sy[j].length))continue;
   const toks=r.tokens.slice();toks[k]=nw;const t=toks.join('');
   if(t.length!==r.text.length||forbidden(t)||corpus.includes(t))continue;
   let same=true;for(let p=0;p<t.length;p++)if(legal(t,p)!==legal(r.text,p)){same=false;break}if(!same)continue;
   const pos=r.tokens.slice(0,k).join('').length;
   orig.push({text:r.text,tokens:r.tokens,row:i,source:r.source});
   aug.push({text:t,tokens:toks,row:i,source:r.source});
   used.add(nw);done=true;break;
  }if(done)break;
 }
}
if(orig.length!==aug.length||orig.length<1000)throw Error('too few matched augmentations: '+orig.length);
for(const [n,x]of [['replay',orig],['pseudo',aug]])fs.writeFileSync(cache+'/'+n+'.jsonl',x.map(r=>JSON.stringify(r)).join('\n')+'\n');
const summary={seed:'xorshift32 0x12345678',matchedRows:orig.length,distinctNovelReplacementWords:used.size,novelWholeSurfaceAbsentInOriginalTraining:used.size,allReservedSignaturesAbsent:true,allRowsSameUTF16Length:true,legalMasksPreserved:true,donorSyllablesFromReviewedTrainingOnly:true,attempts:tried,syntax:'Replace one or two constituent syllables with same phonotactic character-class shape and syllable length, preserve overall syllable offsets; not semantics nor independently human-validated.',replaySha256:createHash('sha256').update(fs.readFileSync(cache+'/replay.jsonl')).digest('hex'),pseudoSha256:createHash('sha256').update(fs.readFileSync(cache+'/pseudo.jsonl')).digest('hex')};
fs.writeFileSync('augment-aggregate.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
