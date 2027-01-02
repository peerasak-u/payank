import numpy as np,json
d=json.load(open('review-aggregate.json'));assert d['gate'];passed=d['passingStrata']
P='../rebuild/';out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 x=np.fromfile(f'silver-f{k}-private.u32',dtype='<u4').reshape(-1,43)
 st=np.where(x[:,1]==1,0,np.where(x[:,0]==1,1,2));eligible=np.flatnonzero(np.isin(st,passed))
 assert len(eligible)>=5000
 rng=np.random.default_rng(31201+k)
 ix=np.sort(rng.choice(eligible,min(15000,len(eligible)),replace=False));x=x[ix];repeat=np.empty_like(x)
 for a,b in [(0,0),(1,0),(1,1)]:
  i=np.flatnonzero((x[:,0]==a)&(x[:,1]==b));cand=np.flatnonzero((m[:,0]==a)&(m[:,1]==b));assert len(cand)>=len(i)
  repeat[i]=m[rng.choice(cand,len(i),replace=False)]
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,mat in [('new',x),('repeat',repeat)]:np.concatenate([m,mat]).tofile(f'{arm}-f{k}-private.u32')
 np.concatenate([m[:,0],x[:,0]]).astype('<f4').tofile(f'f{k}-hard.f32')
 out.append(dict(fold=k,basePositions=len(m),eligibleSilver=len(eligible),appended=len(x),pairCounts=[int(((x[:,0]==a)&(x[:,1]==b)).sum()) for a,b in [(0,0),(1,0),(1,1)]]))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
