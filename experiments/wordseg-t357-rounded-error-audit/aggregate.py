import json,collections
s=json.load(open('selection-aggregate.json'));rows=[json.loads(x) for x in open('sample-private.jsonl')]
cl=[l.strip().split('\t')for l in open('classification-private.tsv')if l.strip()];assert len(rows)==len(cl)==100 and [int(x[0])for x in cl]==list(range(100))
cats=['compound_ambiguity','particles_function','native_orthography','indic_khmer_spelling','names_loan_mixed','whitespace_numeric','ambiguous_label']
out={}
for typ in ['false','miss']:
 c=collections.Counter();j=collections.Counter();wc=collections.Counter();wj=collections.Counter();weightedN=0;setFractions={}
 for q,(_,cat,status) in zip(rows,cl):
  if q['type']!=typ:continue
  key=typ+'|'+q['key'];w=s['errorPopulation'][key]/s['sampleCounts'][key];c[cat]+=1;j[status]+=1;wc[cat]+=w;wj[status]+=w;weightedN+=w
  setFractions[(key,status)]=setFractions.get((key,status),0)+1
 assert sum(c.values())==50
 out[typ]={'sampleCounts':{x:c[x]for x in cats},'sampleJudgment':dict(j),'stratumWeightedCategoryShare':{x:wc[x]/weightedN for x in cats},'stratumWeightedJudgmentShare':{k:v/weightedN for k,v in wj.items()},'population':int(weightedN+.5)}
def totals(choose):
 vals=[v for k,v in s['sourceLengthStats'].items() if choose(k)]
 t={k:sum(v[k]for v in vals) for k in vals[0]}
 return {**t,'exactRecall':t['exactSpans']/t['goldSpans'],'falseCutSpanRate':t['spansWithFalseCuts']/t['goldSpans'],'missedGapRate':t['missedCuts']/t['goldBoundaries']}
s['lengthTotals']={l:totals(lambda k:k.endswith('|'+l))for l in ['1-3','4-6','7+other','7+ThaiOOV']}
s['sourceTotals']={src:totals(lambda k:k.startswith(src+'|'))for src in s['sourceRows']}
s['overall']=totals(lambda k:True)
s['manualAudit']=out
s['caveat']='Deterministic balanced position sample; repeated spans or source roots may cluster. Weighted category shares account for unequal sampling strata, are descriptive not confidence estimates. Avoidable means contextual boundary distinction plausible with better model or generic rule, not known achievable. Ambiguous means lexical granularity/name extent or consistency unclear, not permission to adjust gold.'
open('audit-aggregate.json','w').write(json.dumps(s,indent=2)+'\n')
print(json.dumps({k:s[k]for k in ['overall','lengthTotals','sourceTotals','manualAudit']},indent=2))
