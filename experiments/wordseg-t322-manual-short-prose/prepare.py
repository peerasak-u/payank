import numpy as np,json
s=json.load(open('consensus-aggregate.json'));assert s['gate']
x=np.fromfile('partial-positions-private.u32',dtype='<u4').reshape(-1,43)
assert len(x)==s['kept'] and np.array_equal(x[:,0],x[:,1])
P='../rebuild/';out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 rng=np.random.default_rng(32201+k); repeat=np.empty_like(x)
 for a in (0,1):
  ix=np.flatnonzero(x[:,0]==a);cand=np.flatnonzero(m[:,0]==a)
  repeat[ix]=m[rng.choice(cand,len(ix),replace=False)]
  repeat[ix,1]=a
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,matrix in [('new',x),('repeat',repeat)]:np.concatenate([m,matrix]).tofile(f'{arm}-f{k}-private.u32')
 np.concatenate([m[:,0],x[:,0]]).astype('<f4').tofile(f'f{k}-hard.f32')
 out.append(dict(fold=k,basePositions=len(m),newPositions=len(x),sameSCounts=True,cutFraction=float(x[:,0].mean())))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
