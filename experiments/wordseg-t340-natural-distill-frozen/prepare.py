import numpy as np
m=np.memmap('../rebuild/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
x=np.fromfile('../T330-natural-manual-short/partial-positions-private.u32',dtype='<u4').reshape(-1,43)
base=np.fromfile('../rebuild/crossfit-targets-private.f32',dtype='<f4')
oldw=np.fromfile('../T280-weighted-full/weights-private.f32',dtype='<f4')
assert len(m)==len(base)==len(oldw)==324916 and len(x)==15264
a=np.concatenate([m,x]);a.tofile('train-private.u32')
p=float(m[:,0].mean());q=float(x[:,0].mean());w=np.where(x[:,0]==1,p/q,(1-p)/(1-q)).astype('<f4')
np.concatenate([base,x[:,0].astype('<f4')]).tofile('soft-private.f32');np.concatenate([oldw,w]).tofile('weights-private.f32')
print('positions',len(a),'prior',p,q,'append mean',w.mean())
