"""T373 fixed joint binary + paired rank loss. Design-only; call only after accepted T374 consensus.
Rows: [{group:str, pair:str (contrast only), pool:'T370'|'T374' (contrast only),
domain:'contrast'|'old', y:0|1,features:[sorted unique 0..1023]},...].
Groups already coarsest known split family; exactly paired pos/neg synthetic rows.
"""
import numpy as np
from scipy.sparse import csr_matrix
from scipy.optimize import minimize
from scipy.special import expit
from collections import Counter,defaultdict
W=1024
def fit(rows):
 assert rows and {r['y'] for r in rows}=={0,1}
 n=len(rows);y=np.array([r['y'] for r in rows],dtype=np.float64)
 assert all(r['domain'] in ('contrast','old') and (r['domain']!='old' or r['y']==1) for r in rows)
 pool=lambda r:r['pool'] if r['domain']=='contrast' else 'old'
 keys=[(r['y'],r['domain'],pool(r),r['group'])for r in rows]
 gc=Counter(keys);groups=Counter((a,b,c)for a,b,c,_ in gc)
 domains=Counter(a for a,b in set((a,b)for a,b,_,_ in gc))
 pools=Counter((a,b)for a,b,c in groups)
 mass=np.array([.5/domains[a]/pools[a,b]/groups[a,b,c]/gc[a,b,c,g]for a,b,c,g in keys])
 assert np.isclose(mass[y==0].sum(),.5) and np.isclose(mass[y==1].sum(),.5)
 data=[];ix=[];ptr=[0]
 for r in rows:
  f=r['features'];assert f==sorted(set(f)) and all(0<=j<W for j in f)
  ix.extend(f);data.extend([1.]*len(f));ptr.append(len(ix))
 X=csr_matrix((data,ix,ptr),shape=(n,W))
 bypair=defaultdict(list)
 for j,r in enumerate(rows):
  if r['domain']=='contrast':bypair[(pool(r),r['group'],r['pair'])].append(j)
 pairs=[];pairgroups=Counter()
 for key,ii in bypair.items():
  assert len(ii)==2 and {y[j]for j in ii}=={0,1}
  pos,neg=sorted(ii,key=lambda j:-y[j]);pairs.append((key,pos,neg));pairgroups[key[:2]]+=1
 rankpools=Counter(a for a,_ in pairgroups);assert set(rankpools)=={'T370','T374'}
 pm=np.array([1/len(rankpools)/rankpools[key[0]]/pairgroups[key[:2]] for key,_,_ in pairs])
 assert np.isclose(pm.sum(),1)
 pp=np.array([p for _,p,_ in pairs]);nn=np.array([n for _,_,n in pairs]);D=X[pp]-X[nn]
 def objective(p):
  z=X@p[:W]+p[W]
  margin=1-D@p[:W]
  loss=float(np.dot(mass,np.logaddexp(0,z)-y*z)+.01*np.dot(p[:W],p[:W])+.25*np.dot(pm,np.logaddexp(0,margin)))
  e=(expit(z)-y)*mass
  rank_gradient=D.T@(-.25*pm*expit(margin))
  grad=np.r_[X.T@e+.02*p[:W]+rank_gradient,e.sum()]
  return loss,grad
 r=minimize(objective,np.zeros(W+1),jac=True,method='L-BFGS-B',options={'maxiter':200,'ftol':1e-10,'gtol':1e-6})
 if not r.success:raise RuntimeError(r.message)
 scale=np.float32(max(float(np.abs(r.x[:W]).max())/127,1e-12))
 q=np.clip(np.sign(r.x[:W])*np.floor(np.abs(r.x[:W])/float(scale)+.5),-127,127).astype(np.int8)
 bias=np.float32(r.x[W]);return q,scale,bias
