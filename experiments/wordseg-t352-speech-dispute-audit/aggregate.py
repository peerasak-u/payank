from collections import Counter
import json
sel=json.load(open('selection-aggregate.json'))
cl=[x.strip().split('\t') for x in open('classification-private.tsv') if x.strip()]
assert [int(x[0])for x in cl]==list(range(40))
cat=Counter(x[1]for x in cl);jud=Counter(x[2]for x in cl)
for k in ['compound','function','foreign_mixed','disfluency','spelling','other']:cat.setdefault(k,0)
sel['categoryCounts']=dict(cat);sel['judgmentCounts']=dict(jud)
sel['styleShare']=jud['style']/len(cl)
sel['maskCoverage']=sel['population']['eligibleAcceptedMasked']/sel['population']['eligibleAccepted']
sel['sampleMaskCoverage']=sel['sample']['eligibleAcceptedMasked']/sel['sample']['eligibleAccepted']
sel['judgmentDefinition']={'style':'competing plausible lexical granularity or fixed-expression interpretation; does not establish both valid under contract','clearContract':'one reading clearly preferred by prospective T240, e.g. productive role/nominal head or opaque lexical compound; no change made'}
sel['caveat']='Single reviewer qualitative audit, deterministic position sample, recurring phrases may cluster; not independent human gold or a performance estimate; only exact reviewer disagreement, not agreement errors or uncertainty-only positions.'
open('audit-aggregate.json','w').write(json.dumps(sel,indent=2)+'\n');print(json.dumps(sel,indent=2))
