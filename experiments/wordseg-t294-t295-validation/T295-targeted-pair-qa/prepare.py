import numpy as np,json
agg=json.load(open('review-aggregate.json'));assert agg['gate'] and agg['acceptedPairs']>=20
P='../rebuild/'
x=np.fromfile('new-positions-private.u32',dtype='<u4').reshape(-1,43)
assert len(x)==agg['acceptedPositions']==2*agg['acceptedPairs'] and ((x[:,0]==0).sum()==(x[:,0]==1).sum())
out=[]
for k in range(3):
 m=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 base=np.fromfile(f'../T278-nested-distill-oof/outer{k}-soft-private.f32',dtype='<f4')
 oldw=np.fromfile(f'../T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4')
 assert len(base)==len(m)==len(oldw)
 rng=np.random.default_rng(29501+k);y=x[:,0];repeat=np.empty_like(x)
 for label in (0,1):
  a=np.flatnonzero(y==label);b=np.flatnonzero(m[:,0]==label);pick=rng.choice(b,len(a),replace=False);repeat[a]=m[pick]
  assert np.all(repeat[a,0]==label)
 # L column is inert in this S-only training objective. Match hard labels, not unverified long annotation.
 for arm,new in [('new',x),('repeat',repeat)]:
  assert np.array_equal(new[:,0],y)
  np.concatenate([m,new],axis=0).tofile(f'{arm}-f{k}-private.u32')
 target=np.concatenate([base,y.astype(np.float32)]).astype('<f4');target.tofile(f'f{k}-soft-private.f32')
 labels=np.concatenate([m[:,0],y]);w=np.concatenate([oldw.astype(np.float64),np.ones(len(y))])
 for c in [0,1]:
  a=labels==c;w[a]*=int(a.sum())/w[a].sum()
 w=w.astype('<f4');w.tofile(f'f{k}-weights-private.f32')
 for c in [0,1]:assert abs(w[labels==c].sum(dtype=np.float64)-int((labels==c).sum()))<.02
 out.append({'fold':k,'basePositions':len(m),'appendedPositions':len(x),'total':len(m)+len(x),'eachLabel':len(x)//2})
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
