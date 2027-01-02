import numpy as np,json
d=json.load(open('review-aggregate.json'));assert d['gate']
P='../rebuild/';out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 E=np.fromfile(f'eligible-f{k}-private.u32',dtype='<u4').reshape(-1,43)
 rng=np.random.default_rng(31601+k);a=np.flatnonzero(E[:,0]==0);b=np.flatnonzero(E[:,0]==1)
 n=min(2500,len(a),len(b));assert n>=500
 ix=np.sort(np.concatenate([rng.choice(a,n,replace=False),rng.choice(b,n,replace=False)]));x=E[ix];repeat=np.empty_like(x)
 for y in (0,1):
  i=np.flatnonzero(x[:,0]==y);cand=np.flatnonzero((m[:,0]==y)&(m[:,1]==0));assert len(cand)>=len(i)
  repeat[i]=m[rng.choice(cand,len(i),replace=False)]
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,mat in [('new',x),('repeat',repeat)]:np.concatenate([m,mat]).tofile(f'{arm}-f{k}-private.u32')
 np.concatenate([m[:,0],x[:,0]]).astype('<f4').tofile(f'f{k}-hard.f32')
 out.append(dict(fold=k,basePositions=len(m),eligibleCuts=len(b),eligibleJoins=len(a),appended=2*n,balancedEach=n))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
