import ctypes,itertools,numpy as np
from pathlib import Path
c=ctypes.CDLL(str(Path('posterior.so').resolve())).posterior
fp=np.ctypeslib.ndpointer(np.float32,flags='C_CONTIGUOUS');bp=np.ctypeslib.ndpointer(np.uint8,flags='C_CONTIGUOUS')
c.argtypes=[ctypes.c_int,fp,fp,bp,ctypes.c_float,ctypes.c_float,ctypes.c_float,fp];c.restype=ctypes.c_int
rng=np.random.default_rng(8)
for n in range(2,10):
 for _ in range(10):
  z=rng.normal(size=n).astype(np.float32);lp=rng.normal(size=(n,25)).astype(np.float32);legal=rng.integers(0,2,size=n,dtype=np.uint8);legal[0]=1
  a,t,temp=1.,-1.,1.;out=np.zeros(n,np.float32)
  assert c(n,z,lp,legal,a,t,temp,out)==0
  positions=list(np.flatnonzero(legal[1:])+1)
  score=[];paths=[]
  for k in range(len(positions)+1):
   for combination in itertools.combinations(positions,k):
    path=(0,*combination,n);s=sum(a*lp[i,min(j-i,25)-1]+(z[i]-t if i else 0) for i,j in zip(path[:-1],path[1:]));score.append(s/temp);paths.append(set(path))
  m=np.max(score);p=np.exp(np.asarray(score)-m);p/=p.sum()
  for i in range(1,n):
   ref=sum(p[j] for j,path in enumerate(paths) if i in path)
   ref=np.clip(ref,0.00033535,1-0.00033535);ref=np.log(ref/(1-ref))
   assert abs(out[i]-ref)<0.001,(n,i,out[i],ref)
print('80 exhaustive small-span posterior cases PASS')
