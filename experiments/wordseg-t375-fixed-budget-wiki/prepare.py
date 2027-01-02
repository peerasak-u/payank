import numpy as np,json
N='../T338-natural-train-extended/';S='../T372-wiki-train/';D='../T341-combined-natural-nested/'
x=np.fromfile(S+'partial-positions-private.u32',dtype='<u4').reshape(-1,43)
c=json.load(open(S+'consensus-aggregate.json'));assert c['gate'] and len(x)==c['kept'] and np.array_equal(x[:,0],x[:,1]);
if len(x)>10000:
 n0=round(10000*float(np.mean(x[:,0]==0)));n1=10000-n0;ran=np.random.default_rng(37501);ix=np.sort(np.concatenate([ran.choice(np.flatnonzero(x[:,0]==0),n0,replace=False),ran.choice(np.flatnonzero(x[:,0]==1),n1,replace=False)]));x=x[ix]
cuts=int(x[:,0].sum());joins=len(x)-cuts
rng=np.random.default_rng(37502);suffix=None;slots=np.zeros(len(x),dtype=np.int64);out=[]
for k in range(3):
 m=np.memmap(N+f'new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 old=np.memmap(f'../rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert len(m)==len(old)+34639 and np.array_equal(m[:len(old)],old)
 if suffix is None:
  suffix=np.array(m[len(old):])
  for c in (0,1):
   ix=np.flatnonzero(x[:,0]==c);cand=np.flatnonzero(suffix[:,0]==c)
   slots[ix]=np.sort(rng.choice(cand,len(ix),replace=False))
 assert np.array_equal(suffix,m[len(old):]) and len(np.unique(slots))==len(x)
 assert np.array_equal(suffix[slots,:2],x[:,:2])
 y=np.array(m);y[len(old)+slots]=x
 assert np.array_equal(y[:,:2],m[:,:2]) and np.array_equal(y[:len(old)],old)
 assert np.array_equal(y[len(old)+slots],x)
 keep=np.ones(len(m),dtype=bool);keep[len(old)+slots]=False
 assert np.array_equal(y[keep],m[keep])
 t=np.fromfile(D+f'f{k}-soft.f32',dtype='<f4');w=np.fromfile(D+f'f{k}-weights.f32',dtype='<f4')
 assert len(t)==len(w)==len(y) and np.array_equal(t[len(old):],y[len(old):,0])
 y.tofile(f'replace-f{k}-private.u32')
 out.append(dict(fold=k,oldPositions=len(old),suffixPositions=34639,replaced=len(x),replacedCuts=cuts,replacedJoins=joins,oldPrefixExact=True,unchangedSlotsExact=True,allLabelsExact=True,targetsWeightsReused=True,effectiveChangedRows=int(np.any(suffix[slots]!=x,axis=1).sum())))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
print(out)
