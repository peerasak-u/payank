import fs from'node:fs';import{segment}from'../arena-t25-nodict-contrast/package/base/payank/dist/index.js';import{syllableFeatures,legal,runs}from'../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),P=JSON.parse(fs.readFileSync('partition-private.json')),R=read('../quality-t23-refine/train.jsonl'),E=read('../t18-repair-data/dev.jsonl');
const variants=[[1,1],[2,1],[1,2]],out={};
for(const [fold,rows]of [['train',R],['fit',E],['held',E],['familyFit',R],['familyHeld',R]]){
 let junction=0,eligible=0,affected=0,variantN=0,variantAffected=0,spanUses=0,affectedSpanUses=0;
 const memo=new Map(),unique=new Set(),badUnique=new Set();
 function bad(w){unique.add(w);spanUses++;
  // Frozen grammar frame เอาะ has leading เ and literal after-onset าะ; neither regex is a label heuristic.
  if(!w.includes('เ')||!w.includes('าะ'))return false;
  let b=memo.get(w);if(b===undefined){b=segment(w,{lexicon:false,context:false}).some(x=>x.analysis?.vowel==='เอาะ');memo.set(w,b)}
  if(b){affectedSpanUses++;badUnique.add(w)}return b
 }
 for(const ri of P[fold])for(const run of runs(rows[ri].text)){if(!run.thai||run.text.length<2)continue;const t=run.text,{sy}=syllableFeatures(t);
  for(let i=1;i<sy.length;i++){const loc=sy[i].start;if(!legal(t,loc))continue;junction++;let elig=false,hit=false;
   for(const[l,r]of variants){if(i-l<0||i+r>sy.length)continue;const a=t.slice(sy[i-l].start,loc),b=t.slice(loc,sy[i+r-1].end);if(!a||!b||a.length+b.length>20)continue;
    elig=true;variantN++;const x=[bad(a),bad(b),bad(a+b)];if(x.some(Boolean)){variantAffected++;hit=true}
   }eligible+=elig;affected+=hit
  }
 }
 out[fold]={junctionPositions:junction,eligibleGrammarPositions:eligible,positionsUsingAtLeastOneSpanWithParserFrameAoShort:affected,eligibleVariantScores:variantN,affectedVariantScores:variantAffected,spanScoringUses:spanUses,affectedSpanScoringUses:affectedSpanUses,distinctScoredSpellingSpans:unique.size,distinctAffectedSpellingSpans:badUnique.size};
 console.log(fold,out[fold])
}
fs.writeFileSync('vowel-frame-audit-aggregate.json',JSON.stringify({folds:out,scope:'Frozen T34/T35 sequence frame defect: parser emits เอาะ, unanchored /เอา/ maps it to V_AU; counts only positions/spans that invoked affected frame, not performance impact. No changes to mapping, feature extraction or weights.'},null,2));
