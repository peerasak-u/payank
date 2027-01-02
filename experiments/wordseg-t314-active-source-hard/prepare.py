import numpy as np,json
d=json.load(open('review-aggregate.json'));assert d['gate']
P='../rebuild/';out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 x=np.fromfile(f'new-hard-f{k}-private.u32',dtype='<u4').reshape(-1,43);assert len(x)==d['folds'][k]['consensus']
 rng=np.random.default_rng(31401+k);repeat=np.empty_like(x)
 for y in (0,1):
  i=np.flatnonzero(x[:,0]==y);cand=np.flatnonzero(m[:,0]==y);repeat[i]=m[rng.choice(cand,len(i),replace=False)]
  repeat[i,1]=y # inert S-only surrogate column, untouched base original
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,mat in [('new',x),('repeat',repeat)]:np.concatenate([m,mat]).tofile(f'{arm}-f{k}-private.u32')
 np.concatenate([m[:,0],x[:,0]]).astype('<f4').tofile(f'f{k}-hard.f32')
 out.append(dict(fold=k,basePositions=len(m),suffixPositions=len(x),cuts=int(x[:,0].sum()),matchesExactS=True))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
