import numpy as np,ctypes,json,pathlib,sys
from scipy.optimize import minimize
lib=ctypes.CDLL(str(pathlib.Path('likelihood.so').resolve()))
f=lib.evaluate;f.restype=ctypes.c_double;f.argtypes=[ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_void_p]
def fun(d,x):
 x=np.ascontiguousarray(x,dtype=np.float64);g=np.zeros(24,dtype=np.float64)
 v=f(d.ctypes.data,d.size,x.ctypes.data,g.ctypes.data)
 assert np.isfinite(v) and np.isfinite(g).all()
 return v,g
# Tiny synthetic check versus exhaustive explicit distribution and central finite differences.
import itertools
rng=np.random.default_rng(37801)
mx=0.;err=0.
for i in range(50):
 n=int(rng.integers(1,8));start,end=rng.integers(0,3,2);z=rng.normal(size=n).astype(np.float32);y=rng.integers(0,2,n);d=rng.integers(0,3,n)
 arr=np.asarray([n,start,end]+np.stack([z,y,d],axis=1).ravel().tolist(),dtype=np.float32);x=rng.normal(0,.4,24)
 def energy(y):return x[12+2*start+y[0]]+x[18+2*end+y[-1]]+sum(y[i]*float(z[i]) for i in range(n))+sum(x[4*d[i]+2*y[i-1]+y[i]]for i in range(1,n))
 exact=(np.logaddexp.reduce([energy(s) for s in itertools.product(range(2),repeat=n)])-energy(y))/n+.001*np.sum(x*x)
 val,g=fun(arr,x);mx=max(mx,abs(exact-val))
 for j in range(24):
  a=x.copy();b=x.copy();a[j]+=1e-5;b[j]-=1e-5;fd=(fun(arr,a)[0]-fun(arr,b)[0])/2e-5;err=max(err,abs(fd-g[j]))
assert mx<1e-10 and err<1e-8,(mx,err)
pathlib.Path('likelihood-parity.json').write_text(json.dumps({'syntheticCases':50,'maxNLLAbsError':mx,'gradientChecks':1200,'maxGradAbsError':err},indent=2)+'\n')
out=[]
for seed in (6101,7103):
 for k in range(3):
  d=np.fromfile(f'fit-f{k}-s{seed}-private.f32',dtype='<f4');base,g=fun(d,np.zeros(24))
  res=minimize(lambda x:fun(d,x),np.zeros(24),jac=True,method='L-BFGS-B',bounds=[(-2,2)]*24,options={'maxiter':100,'ftol':1e-10,'gtol':1e-6})
  assert res.success,(res.message,res.nit)
  theta=res.x.astype(np.float32);after,_=fun(d,theta)
  assert after<base and np.max(np.abs(theta))<=2
  pathlib.Path(f'theta-f{k}-s{seed}.json').write_text(json.dumps([float(x) for x in theta],separators=(',',':'))+'\n')
  out.append({'fold':k,'seed':seed,'iterations':res.nit,'beforeNLL':base,'afterNLL':after,'min':float(theta.min()),'max':float(theta.max())})
  print(out[-1],flush=True)
pathlib.Path('fit-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
