import fs from 'node:fs';
import {segment} from '../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
const rows=fs.readFileSync('loan-classes-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const th=/[ก-ฮ]/u,explicit=/[ะาๅำัิีึืุูเแโใไ]/u,tones=/[่้๊๋]/u;
function audit(w){
 const sy=segment(w,{lexicon:false,context:false});
 const p=sy[0],q=sy.at(-1),a=p?.analysis,b=q?.analysis;
 // A deterministic grammar analysis is a proxy, not phonetic gold.
 const firstShortOpen=sy.length>=2&&a&&!a.coda&&p.text.length<=3&&(!explicit.test(p.text)||/[ะั็]/u.test(p.text));
 const firstShortNasal=sy.length>=2&&a&&p.text.length<=3&&(/[งญณนม]/u.test(a.coda||'')||/ำ/u.test(p.text));
 const starts=w.replace(/^[เแโใไ]/u,'');
 return {characters:w.length,grammarSyllables:sy.length,marksSilent:+/์/u.test(w),markShort:+/็/u.test(w),tones:+tones.test(w),strongToneMarks:+/[๊๋]/u.test(w),indicGraphemes:+/[ฎฏฐฑฒณธภศษฬฤฦ]/u.test(w),modernGraphemes:+/[ซฟฮ]/u.test(w),writtenEndCoronal:+/[จญรล]$/u.test(w),writtenEndOther:+/[ฟซฮ]$/u.test(w),anyParsedCoronalCoda:+sy.some(x=>/[จญรล]/u.test(x.analysis?.coda||'')),anyParsedNasalCoda:+sy.some(x=>/[งญณนม]/u.test(x.analysis?.coda||'')),terminalParsedOpen:+(!!b&&!b.coda),terminalExplicitOpen:+(!!b&&!b.coda&&explicit.test(q.text)),firstShortOpen:+!!firstShortOpen,firstShortNasal:+!!firstShortNasal,anyImplicitFrame:+sy.some(x=>x.analysis?.rule?.includes('สระแฝง')),doubleR:+/รร/u.test(w),initialAdjacentConsonants:+/^[ก-ฮ]{2}/u.test(starts),foreignClusterHint:+/^(?:บ[ลร]|ดร|ฟร|ฟล)/u.test(starts),unknownGrammarFragment:+sy.some(s=>!s.analysis)};
}
const summaries={};
for(const r of rows){const x=audit(r.word);for(const g of new Set([r.label,r.source_language,...(r.register==='royal'?['khmer_royal']:r.label==='khmer'?['khmer_ordinary']:[])])){
 const m=summaries[g]??={n:0,totals:{}};m.n++;for(const [k,v]of Object.entries(x))m.totals[k]=(m.totals[k]||0)+v;
}}
// Khmer label equals language: dedup group per row (fix by separate group set in loop).
for(const m of Object.values(summaries))m.rates=Object.fromEntries(Object.entries(m.totals).map(([k,v])=>[k,v/m.n]));
fs.writeFileSync('cue-aggregate.json',JSON.stringify({note:'Descriptive sample-specific associations only, no model training. Written graphemes and grammar-analysis proxies; source selection bias and origin overlap substantial.',groups:summaries},null,2));
for(const [g,m]of Object.entries(summaries))console.log(g,m.n,Object.fromEntries(Object.entries(m.rates).map(([k,v])=>[k,Math.round(v*1000)/1000])));
