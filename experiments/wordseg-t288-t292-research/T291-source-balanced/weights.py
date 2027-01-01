import numpy as np,json,collections
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
RF=json.load(open(P+'row-folds-private.json'));rn=json.load(open(P+'row-counts-private.json'));roots=json.load(open(P+'group-roots-private.json'));rows=[json.loads(x) for x in open(P+'v13-private.jsonl')]
src=np.array([r.get('contextSource') or '(missing)' for r in rows]);sp=np.repeat(src,rn)
assert len(sp)==len(M)==len(F) and np.array_equal(np.repeat(RF,rn),F)
agg=[]
for k in range(3):
 groups=collections.defaultdict(set)
 for i,s in enumerate(src):
  if RF[i]!=k and rn[i]:groups[s].add(roots[i])
 counts={str(s):len(g) for s,g in groups.items()};med=float(np.median(list(counts.values())))
 mult={s:float(np.clip(np.sqrt(med/n),.5,2)) for s,n in counts.items()}
 ix=np.flatnonzero(F!=k);mat=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(mat,M[ix])
 old=np.fromfile(f'../T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4');assert len(old)==len(ix)
 w=old.astype(np.float64)*np.array([mult[s] for s in sp[ix]])
 y=mat[:,0];classes=[]
 for c in (0,1):
  a=y==c;orig=int(a.sum());w[a]*=orig/w[a].sum();classes.append(dict(label=c,positions=orig,mass=float(w[a].sum())))
 assert np.isfinite(w).all() and (w>0).all()
 w=w.astype('<f4');w.tofile(f'fold{k}-weights-private.f32')
 for c in (0,1):assert abs(w[y==c].sum(dtype=np.float64)-int((y==c).sum()))<.02
 agg.append(dict(outerFold=k,positions=len(ix),groups=len(counts),medianRoots=med,minWeight=float(w.min()),maxWeight=float(w.max()),classes=classes,sources=[dict(source=s,roots=n,multiplier=mult[s]) for s,n in sorted(counts.items())]))
open('weight-aggregate.json','w').write(json.dumps(agg,indent=2)+'\n');print([(a['outerFold'],a['groups'],a['medianRoots'],a['minWeight'],a['maxWeight']) for a in agg])
