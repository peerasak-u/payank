// Offline aggregate only. Spelling cues, no word-level identity lookup.
import fs from'node:fs';
import {segment} from '../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
const rows=fs.readFileSync('data-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
const middle=/^[กจฎฏดตบปอ]$/u,high=/^[ขฃฉฐถผฝศษสห]$/u,canonicalCoda=/^[กดบงนมยว]$/u,cons=/^(?![ฤฦ])[ก-ฮ]$/u;
const rows5=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];const v=new Map;for(let i=0;i<5;i++)for(let j=0;j<5;j++)v.set(rows5[i][j],[i,j]);
const nativeCluster=/^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย)$/u;
function P(a,b){const x=v.get(a),y=v.get(b);if(!x||!y||x[0]!==y[0]||a==='ง'&&b==='ง')return false;return x[1]===4||x[1]===0&&y[1]<2||x[1]===2&&[2,3].includes(y[1])}
function cues(word){
 const firstGraph=word.match(/[ก-ฮ]/u)?.[0]||'',firstVocalic=/[ฤฦ]/u.test(firstGraph),c=firstVocalic?'':firstGraph,end=word.at(-1),seg=segment(word,{lexicon:false,context:false});
 let pali=false,gem=false,crossVarga=false,sDental=false,nonNativeRY=false,anyConsonantPair=false;
 for(let i=0;i<word.length-1;i++){const a=word[i],b=word[i+1],x=v.get(a),y=v.get(b);pali||=P(a,b);gem||=cons.test(a)&&a===b;crossVarga||=!!x&&!!y&&x[0]!==y[0];sDental||=a==='ส'&&/[ตถทธน]/u.test(b);nonNativeRY||=cons.test(a)&&/[รย]/u.test(b)&&!nativeCluster.test(a+b);anyConsonantPair||=cons.test(a)&&cons.test(b)}
 const lastCoda=seg.at(-1)?.analysis?.coda||'',lastKnown=seg.at(-1)?.kind==='syllable';
 return{
  length:word.length,
  firstMid:middle.test(c),firstHigh:high.test(c),firstLow:!!c&&!middle.test(c)&&!high.test(c),firstVocalic,
  initialRare:/^[ฆฌญฎฏฐฑฒณธภศษฬ]$/u.test(c),
  anyRare:/[ฆฌญฎฏฐฑฒณธภศษฬ]/u.test(word),
  sansLetters:/[ศษ]/u.test(word),rueLue:/[ฤฦ]/u.test(word),roHan:word.includes('รร'),
  vowelAiMaiMuan:word.includes('ใ'),vowelAiMaiMalai:word.includes('ไ'),vowelUe:/[ึื]/u.test(word),vowelAm:word.includes('ำ')||word.includes('ํา'),
  leadingVowel:/[เแโใไ]/u.test(word),aboveBelowVowel:/[ัิีึืุู]/u.test(word),postVowel:/[ะาๅำ]/u.test(word),
  toneMark:/[่้๊๋]/u.test(word),silentMark:word.includes('์'),phinthu:word.includes('ฺ'),
  orthographicTerminalCanonical:canonicalCoda.test(end),orthographicTerminalOther:cons.test(end)&&!canonicalCoda.test(end)&&!/[ฤฦ]/u.test(end),
  grammarFinalKnown:lastKnown,grammarFinalCodaCanonical:lastKnown&&canonicalCoda.test(lastCoda),grammarFinalCodaAlternative:lastKnown&&!!lastCoda&&!canonicalCoda.test(lastCoda),
  grammarFinalOpen:lastKnown&&!lastCoda,
  grammarSingleKnownSpan:seg.length===1&&seg[0].kind==='syllable',
  grammarAnyUnknown:seg.some(s=>s.kind==='unknown'),grammarImplicitVowel:seg.some(s=>s.analysis?.rule?.startsWith('สระแฝง')),
  grammarAnyOnsetPair:seg.some(s=>s.analysis?.onset?.length>1),
  paliCompatiblePair:pali,adjacentGeminate:gem,adjacentCrossVarga:crossVarga,adjacentSDental:sDental,adjacentNonNativeRY:nonNativeRY,anyConsonantPair,
 };
}
function aggregate(D){
 const out={};for(const r of D){const group=out[r.label]??={n:0,counts:{},length:0};group.n++;const z=cues(r.word);group.length+=z.length;for(const[k,v]of Object.entries(z))if(k!=='length')group.counts[k]=(group.counts[k]||0)+ +v}
 for(const x of Object.values(out)){x.meanCodeUnits=x.length/x.n;delete x.length;x.rate=Object.fromEntries(Object.entries(x.counts).map(([k,v])=>[k,v/x.n]))}return out;
}
const data={notes:'Codepoint/graph features are structural cues, not pronunciation evidence. Last written consonant may realize a vowel or be silent; grammar coda and syllable span estimates are Payank guesses, not gold. Same-row adjacent varga compatibility applies only to orthographic adjacency; does not imply actual Pali origin. Native labels primarily pedagogical/comparative; Indic held rows academic source, dual forms separate.',all:aggregate(rows),heldOnly:aggregate(rows.filter(r=>r.split==='held')),pedagogical:aggregate(rows.filter(r=>r.source_kind.startsWith('pedagogical'))),academicComparative:aggregate(rows.filter(r=>!r.source_kind.startsWith('pedagogical')))};
fs.writeFileSync('cue-distribution-aggregate.json',JSON.stringify(data,null,2));
for(const [fold,group]of Object.entries({all:data.all,held:data.heldOnly})){console.log(fold);for(const [label,g]of Object.entries(group))console.log(label,g.n,'len',g.meanCodeUnits.toFixed(2),...['toneMark','anyRare','sansLetters','rueLue','roHan','silentMark','orthographicTerminalCanonical','orthographicTerminalOther','grammarFinalCodaCanonical','grammarFinalCodaAlternative','grammarFinalOpen','paliCompatiblePair','adjacentGeminate','adjacentSDental','adjacentNonNativeRY','grammarSingleKnownSpan','grammarAnyUnknown'].map(k=>k+'='+g.counts[k]+'/'+g.n))}
