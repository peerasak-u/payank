import json, numpy as np, collections, hashlib
P='../rebuild/'
rows=[json.loads(l) for l in open(P+'v13-private.jsonl')]
roots=json.load(open(P+'group-roots-private.json'));folds=json.load(open(P+'row-folds-private.json'));counts=np.array(json.load(open(P+'row-counts-private.json')))
R=np.repeat(np.arange(len(rows)),counts);M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
assert len(R)==len(M)
group=collections.defaultdict(list)
for i,g in enumerate(roots):group[g].append(i)
sizes={g:int(counts[ix].sum()) for g,ix in group.items()}
domain=lambda r:r.get('domain') or ''
agg=[]
for d in ('wiki','tatoeba','chat'):
 for k in range(3):
  fit={g for g,I in group.items() if folds[I[0]]!=k};assert all(folds[i]!=k for g in fit for i in group[g])
  affected={g for g in fit if any(domain(rows[i])==d for i in group[g])}
  mass=sum(sizes[g] for g in affected)
  candidates=sorted(fit-affected,key=lambda g:hashlib.sha256(f't307~{d}~{k}~{g}'.encode()).hexdigest())
  control=set();acc=0
  for g in candidates:
   if acc+sizes[g]<=mass:
    control.add(g);acc+=sizes[g]
   if acc==mass:break
  assert abs(mass-acc) <= max(100,0.005*(sum(sizes[g] for g in fit)-mass))
  for arm,drop in [('excluded',affected),('matched',control)]:
   ix=np.isin(R,[i for g in fit-drop for i in group[g]])
   sample=np.array(M[ix]);sample.tofile(f'{d}-f{k}-{arm}.u32');sample[:,0].astype('<f4').tofile(f'{d}-f{k}-{arm}.f32')
   agg.append(dict(domain=d,fold=k,arm=arm,positions=len(sample),excludedGroups=len(drop),excludedPositions=sum(sizes[g] for g in drop),heldRows=sum(folds[i]==k and domain(rows[i])==d and not(r.get('maskPositions') or r.get('shortMaskPositions') or r.get('longMaskPositions')) for i,r in enumerate(rows))))
open('prepare-aggregate.json','w').write(json.dumps(agg,indent=2)+'\n')
print('prepared',len(agg),'fold-arm matrices')
