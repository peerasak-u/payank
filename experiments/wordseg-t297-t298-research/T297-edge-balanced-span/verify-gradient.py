import numpy as np
def loss(z,y):
 m=(1-2*y)*(z+.3);e=np.exp(m);groups=np.unique(y);coeff=.5/len(groups)
 return sum(coeff*np.log1p(e[y==k].mean()) for k in groups)
def grad(z,y):
 m=(1-2*y)*(z+.3);e=np.exp(m);coeff=.5/len(np.unique(y));out=np.empty_like(z)
 for k in np.unique(y):
  mask=y==k;out[mask]=coeff*(1-2*k)*e[mask]/(mask.sum()+e[mask].sum())
 return out
rng=np.random.default_rng(29701);maxerr=0
for y in [np.array([0]),np.array([1,1]),np.array([0,1,0,0,1]),np.array([0]*20+[1])]:
 z=rng.standard_normal(len(y));g=grad(z,y);eps=1e-5
 numerical=np.array([(loss(z+np.eye(len(z))[j]*eps,y)-loss(z-np.eye(len(z))[j]*eps,y))/(2*eps) for j in range(len(z))])
 maxerr=max(maxerr,float(np.max(np.abs(g-numerical))));assert np.max(np.abs(g-numerical))<1e-8
 assert np.sum(np.abs(g))<.5
print('finite-difference gradients validated; max abs error',maxerr)
