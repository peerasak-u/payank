import {segment} from '../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
import {INITIAL_PAIR} from '../arena-t25-nodict-contrast/package/base/payank/dist/phonology.js';
const C={test:s=>/^[ก-ฮ]$/u.test(s)&&!/[ฤฦ]/u.test(s)},TH=/^[ก-ฮะ-ฺเ-๎]+$/u,RARE=/[ฆฌญฎฏฐฑฒณธภศษฬ]/u;
const G=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];
const gmap=new Map;for(let i=0;i<G.length;i++)for(let j=0;j<5;j++)gmap.set(G[i][j],[i,j]);
const mid='กจฎฏดตบปอ',high='ขฉฐถผฝศษสห';
const nativeFinal='กดบนงมยว';
const altFinalK='ขคฆ',altFinalT='จชซฎฏฐฑฒตถทธศษส',altFinalP='ปพฟภ',altFinalN='ญณรลฬ';
const count=(s,regex)=>[...s].filter(c=>regex.test(c)).length;
const has=(s,chars)=>[...s].filter(c=>chars.includes(c)).length;
const mean=(x,n)=>n?x/n:0;
export function orthography(w){
 const s=segment(w,{lexicon:false,context:false}).filter(x=>x.kind!=='other');
 const L=w.length,K=s.length,chars=[...w].filter(c=>C.test(c)),n=chars.length;
 const f={length:L,syllableCount:K};const put=(k,v)=>f[k]=v;const c=(k,rx)=>put(k,count(w,rx));
 // Raw spelling only, no exact word or ngram ID.
 put('consonantCount',n); c('rareConsonants',RARE); c('indicSibilants',/[ศษ]/u);c('indicVowelsIndependent',/[ฤฦ]/u);c('thaiTone1',/่/u);c('thaiTone2',/้/u);c('thaiTone34',/[๊๋]/u);c('silentMark',/์/u);c('shortMark',/็/u);c('niggahita',/ํ/u);c('pinthu',/ฺ/u);
 c('vowelLeadE',/เ/u);c('vowelLeadAE',/แ/u);c('vowelLeadO',/โ/u);c('vowelLeadMaiMuan',/ใ/u);c('vowelLeadMaiMalai',/ไ/u);
 c('vowelAshort',/ะ/u);c('vowelAlong',/า/u);c('vowelAm',/ำ/u);c('vowelAClosed',/ั/u);c('vowelI',/ิ/u);c('vowelII',/ี/u);c('vowelUE',/ึ/u);c('vowelUEE',/ื/u);c('vowelU',/ุ/u);c('vowelUU',/ู/u);c('vowelLakkhangyao',/ๅ/u);
 put('rrPair',Number(w.includes('รร')));put('firstC_rare',+(RARE.test(chars[0]??'')));
 put('firstC_mid',+(!!chars[0]&&mid.includes(chars[0])));put('firstC_high',+(!!chars[0]&&high.includes(chars[0])));
 put('lastCharVowelOrMark',+(w.length>0&&!C.test(w.at(-1))));
 put('lastC_canonical',+(!!chars.at(-1)&&nativeFinal.includes(chars.at(-1))));put('lastC_nonCanonicalK',+(!!chars.at(-1)&&altFinalK.includes(chars.at(-1))));put('lastC_nonCanonicalT',+(!!chars.at(-1)&&altFinalT.includes(chars.at(-1))));put('lastC_nonCanonicalP',+(!!chars.at(-1)&&altFinalP.includes(chars.at(-1))));put('lastC_nonCanonicalN',+(!!chars.at(-1)&&altFinalN.includes(chars.at(-1))));
 let adj=0,same=0,cross=0,pali=0,doub=0,nasal=0,unknownPair=0,nativeOnset=0;
 for(let i=0;i<w.length-1;i++){
  let a=w[i],b=w[i+1];if(!C.test(a)||!C.test(b))continue;adj++;const x=gmap.get(a),y=gmap.get(b);doub+=+(a===b);nativeOnset+=+INITIAL_PAIR.test(a+b);
  if(!x||!y){unknownPair++;continue}
  if(x[0]===y[0]){same++;nasal+=+(x[1]===4);
   // Classical Pali orthographic heuristic. Row 1 before row 1/2, row 3 before row 3/4, row 5 before any same-varga.
   pali+=+(x[1]===0&&y[1]<=1||x[1]===2&&y[1]>=2&&y[1]<=3||x[1]===4);
  }else cross++;
 }
 for(const[k,v]of Object.entries({adjacentConsonantPairs:adj,sameVargaPairs:same,crossVargaPairs:cross,paliCompatiblePairs:pali,doubleConsonantPairs:doub,nasalSameVargaPairs:nasal,nonVargaPairs:unknownPair,commonInitialPairs:nativeOnset}))put(k,v);
 const counts={unknownSyllables:0,openSyllables:0,implicitVowelOpen:0,implicitVowelClosed:0,explicitVowelSyllables:0,onsetCluster:0,onsetUncommon:0,syllableTone:0,syllableSilent:0,codaCanonical:0,codaAltK:0,codaAltT:0,codaAltP:0,codaAltN:0,codaCluster:0,codaWrittenRorL:0,codaWrittenJorNya:0,shortWeakInitial:0,shortWeakNonfinal:0};
 for(let i=0;i<s.length;i++){let z=s[i],a=z.analysis;if(!a){counts.unknownSyllables++;continue}
 const oc=a.onset??'',co=a.coda??'',implicit=a.rule?.startsWith('สระแฝง'),open=!co;
 counts.openSyllables+=+open;counts.implicitVowelOpen+=+(implicit&&open);counts.implicitVowelClosed+=+(implicit&&!open);counts.explicitVowelSyllables+=+(!implicit);
 counts.onsetCluster+=+(oc.length>1);counts.onsetUncommon+=+(RARE.test(oc));counts.syllableTone+=+!!a.tone;counts.syllableSilent+=+!!a.silent;
 if(co){counts.codaCanonical+=+(co.length===1&&nativeFinal.includes(co));counts.codaAltK+=+(co.length===1&&altFinalK.includes(co));counts.codaAltT+=+(co.length===1&&altFinalT.includes(co));counts.codaAltP+=+(co.length===1&&altFinalP.includes(co));counts.codaAltN+=+(co.length===1&&altFinalN.includes(co));counts.codaCluster+=+(co.length>1);counts.codaWrittenRorL+=+(/[รล]/u.test(co));counts.codaWrittenJorNya+=+(/[จญ]/u.test(co))}
 const weak=!!implicit&&open&&z.text.length<=2;counts.shortWeakInitial+=+(i===0&&weak&&K>1);counts.shortWeakNonfinal+=+(i<K-1&&weak);
 }
 for(const[k,v]of Object.entries(counts))put(k,v);
 // Proportions prevent the longer class winning solely on absolute rare-letter count.
 put('rarePerConsonant',mean(f.rareConsonants,n));put('tonePerSyllable',mean(f.thaiTone1+f.thaiTone2+f.thaiTone34,K));put('explicitVowelPerSyllable',mean(f.explicitVowelSyllables,K));put('altCodaPerSyllable',mean(f.codaAltK+f.codaAltT+f.codaAltP+f.codaAltN,K));put('paliCompatiblePerAdjacent',mean(pali,adj));
 return f;
}
export const featureNames=Object.keys(orthography('กบ'));
