from collections import defaultdict,Counter
import json,re
r=[json.loads(x) for x in open('../rebuild/v13-private.jsonl')]
f=json.load(open('../rebuild/row-folds-private.json'));g=json.load(open('../rebuild/group-roots-private.json'))
thai=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$')
# Strict row: all positions trusted as in prior diagnostics. Surface conflicts within original fold alone.
d=[defaultdict(lambda: defaultdict(list)) for _ in range(3)]
for i,x in enumerate(r):
 if any(x.get(k) for k in ('maskPositions','shortMaskPositions','longMaskPositions')):continue
 a=x['tokens']
 for j,t in enumerate(a):
  if len(t)>=7 and thai.fullmatch(t):d[f[i]][t][0].append(i)
  if j+1<len(a):
   u=t+a[j+1]
   if len(u)>=7 and thai.fullmatch(u):d[f[i]][u][1].append(i)
def trust(x):
 if x.get('reviewStatus')=='exact_consensus':return 'exact_consensus'
 if x.get('reviewStatus')=='exact':return 'exact'
 if x.get('reviewStatus') is None:return 'unreviewed_metadata'
 return 'other_review'
result=[]
for k in range(3):
 c=Counter();cross=Counter();source=Counter();sameLabelRoot=0;total=0
 for t,by in d[k].items():
  if not by[0] or not by[1]:continue
  left=set(g[i] for i in by[0]);right=set(g[i] for i in by[1])
  if not any(a!=b for a in left for b in right):continue
  total+=1
  labels=[set(trust(r[i]) for i in by[b]) for b in [0,1]]
  for b in [0,1]:
   for i in set(by[b]):c[(b,trust(r[i]))]+=1
  # forms where only one label was high consensus (not a ground-truth assumption)
  if ('exact_consensus' in labels[0])!=('exact_consensus' in labels[1]):cross['consensus_only_joined' if 'exact_consensus' in labels[0] else 'consensus_only_split']+=1
  if 'exact_consensus' in labels[0] and 'exact_consensus' in labels[1]:cross['consensus_both']+=1
  if 'exact' in labels[0] and 'exact' in labels[1]:cross['exact_both']+=1
  if 'unreviewed_metadata' in labels[0] and 'unreviewed_metadata' in labels[1]:cross['unreviewed_both']+=1
  for b in [0,1]:
   for i in set(by[b]):
    x=r[i];source[(b,x.get('contextSource') or '(none)')]+=1
 result.append(dict(fold=k,forms=total,counts={f'{b}:{a}':n for (b,a),n in c.items()},conflictTrust=dict(cross),topSources=[[b,s,n] for (b,s),n in source.most_common(12)]))
print(json.dumps(result,indent=2));open('aggregate.json','w').write(json.dumps({'scope':'Descriptive only strict own-training conflicts within each original group fold; review metadata does not prove gold correctness.', 'folds':result},indent=2)+'\n')
