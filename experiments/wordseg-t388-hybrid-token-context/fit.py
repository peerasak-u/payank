"""Fixed sparse optimizer; no inputs read until independently accepted T370 handoff.
Expected rows: [{'group':str,'domain':'contrast'|'old','y':0|1,'features':[unique 0..1023]},...].
This file is design-only until root authorizes fitting after consensus."""
import numpy as np
from scipy.sparse import csr_matrix
from scipy.optimize import minimize
from scipy.special import expit
from collections import Counter
W=2048
def fit(rows):
 assert rows and {r['y'] for r in rows}=={0,1}
 n=len(rows);y=np.array([r['y'] for r in rows],dtype=np.float64)
 assert all(r['domain'] in ('contrast','old') and (r['domain']!='old' or r['y']==1) for r in rows)
 keys=[(r['y'],r['domain'],r['group']) for r in rows];gc=Counter(keys)
 groups=Counter((a,b) for a,b,_ in gc)
 mass=np.array([.5/(2 if a==1 and (1,'old') in groups and (1,'contrast') in groups else 1)/groups[a,b]/gc[a,b,g] for a,b,g in keys])
 assert np.isclose(mass[y==0].sum(),.5) and np.isclose(mass[y==1].sum(),.5)
 data=[];ix=[];ptr=[0]
 for r in rows:
  f=r['features'];assert f==sorted(set(f)) and all(0<=j<W for j in f)
  ix.extend(f);data.extend([1.]*len(f));ptr.append(len(ix))
 X=csr_matrix((data,ix,ptr),shape=(n,W))
 def objective(p):
  z=X@p[:W]+p[W];loss=float(np.dot(mass,np.logaddexp(0,z)-y*z)+.01*np.dot(p[:W],p[:W]))
  e=(expit(z)-y)*mass;grad=np.r_[X.T@e+.02*p[:W],e.sum()]
  return loss,grad
 r=minimize(objective,np.zeros(W+1),jac=True,method='L-BFGS-B',options={'maxiter':200,'ftol':1e-10,'gtol':1e-6})
 if not r.success:raise RuntimeError(r.message)
 scale=np.float32(max(float(np.abs(r.x[:W]).max())/127,1e-12));q=np.clip(np.sign(r.x[:W])*np.floor(np.abs(r.x[:W])/float(scale)+.5),-127,127).astype(np.int8)
 bias=np.float32(r.x[W]);return q,scale,bias
