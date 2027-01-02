import numpy as np,json
s=json.load(open('consensus-aggregate.json'));assert s['gate']
old=np.fromfile('../T330-natural-manual-short/partial-positions-private.u32',dtype='<u4').reshape(-1,43)
x2=np.fromfile('partial-positions-private.u32',dtype='<u4').reshape(-1,43)
assert len(x2)==s['kept'] and np.array_equal(x2[:,0],x2[:,1]);x=np.concatenate([old,x2],axis=0)
P='../rebuild/';out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 rng=np.random.default_rng(33801+k);repeat=np.empty_like(x)
 for a in (0,1):
  ix=np.flatnonzero(x[:,0]==a);cand=np.flatnonzero(m[:,0]==a)
  repeat[ix]=m[rng.choice(cand,len(ix),replace=False)];repeat[ix,1]=a
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,mat in [('new',x),('repeat',repeat)]:np.concatenate([m,mat]).tofile(f'{arm}-f{k}-private.u32')
 y=np.concatenate([m[:,0],x[:,0]]).astype('<f4');y.tofile(f'f{k}-hard.f32')
 p=np.mean(m[:,0]);q=np.mean(x[:,0]);w=np.ones(len(y),dtype='<f4');w[len(m):]=np.where(x[:,0]==1,p/q,(1-p)/(1-q));w.tofile(f'f{k}-weights.f32')
 out.append(dict(fold=k,basePositions=len(m),T330Positions=len(old),T338Positions=len(x2),newPositions=len(x),sameSCounts=True,baseCut=float(p),appendCut=float(q),differencePP=float(abs(p-q)*100),cutWeight=float(p/q),joinWeight=float((1-p)/(1-q))))
open('prepare-aggregate.json','w').write(json.dumps({'folds':out,'weightedPrimary':any(r['differencePP']>5 for r in out)},indent=2)+'\n');print(out)
