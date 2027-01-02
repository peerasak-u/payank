import json,collections
from pathlib import Path
J=lambda p:json.load(open(p))
A=J('../T429-literal-view-consistency-design/membership-private.json');B=J('../T440-signature-density-design/membership-private.json');old=J('../T446-capacity-ceiling/rows-private.json');roots=J('../rebuild/group-roots-private.json');folds=J('../rebuild/row-folds-private.json');counts=J('../rebuild/row-counts-private.json')
assert len(roots)==len(folds)==len(counts)
held=set(A['diagnostic'])|set(B['diagnostic'])
for p in ['T413-bmes-teacher','T414-robust-bmes-teacher','T415-short-anchor-posterior','T416-block-router-teacher','T417-consistent-structured-distill-design']:
 for x in J('../'+p+'/cert-split-private.json'):held.update(x['cert'])
heldRoots={roots[i]for i in held}
f1=set(A['fit']);f2=set(B['fit'])
u=f1|f2
eligible={i for i in u if roots[i] not in heldRoots}
base={r['i']for r in old}
assert base.issubset(eligible) and not {roots[i]for i in eligible}&heldRoots
def stat(ids):
 rf=collections.defaultdict(set)
 for i in ids:rf[roots[i]].add(folds[i])
 assert all(len(v)==1 for v in rf.values())
 return {'rows':len(ids),'roots':len(rf),'positions':sum(counts[i]for i in ids),'byFold':{str(f):{'rows':sum(folds[i]==f for i in ids),'roots':len({roots[i]for i in ids if folds[i]==f}),'positions':sum(counts[i]for i in ids if folds[i]==f)}for f in range(3)}}
b=stat(base);e=stat(eligible);extra=stat(eligible-base);qual=all(e[k]>=1.25*b[k]for k in ('rows','roots','positions')) and all(v['roots']>100 for v in extra['byFold'].values())
out={'scope':'metadata-only prospective union, no text/features/gold or model access','base':b,'candidate':e,'additional':extra,'excludedRoots':len(heldRoots),'worthFurtherAudit':qual,'notAuthorizedForTraining':True}
json.dump(out,open('inventory-aggregate.json','x'),indent=2);print(out)
