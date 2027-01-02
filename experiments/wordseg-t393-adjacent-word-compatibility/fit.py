import json,pathlib,collections,hashlib
import numpy as np
from scipy import sparse,optimize,special
P=pathlib.Path('.')
assert json.load(open('oracle-aggregate.json'))['allGatesPass']
def build(tag):
 rows=[json.loads(l)for l in open(tag+'-private.jsonl')]
 N=sum(len(r['arcs'])for r in rows);A=np.empty((N,2,8),dtype=np.float64);start=[];at=0;rootRows=collections.Counter()
 for r in rows:
  start.append(at);n=len(r['arcs'])
  if n:A[at:at+n]=np.asarray(r['arcs'],dtype=np.float64)
  if r['pairs']:rootRows[r['root']]+=1
  at+=n
 assert at==N
 mu=A.mean(axis=0);A-=mu
 arcs=np.einsum('ni,nj->nij',A[:,0],A[:,1]).reshape(N,64)
 pairIds={};pairFeatures=[];ia=[];ja=[];va=[];ip=[];jp=[];vp=[];base=[];w=[];kind=[]
 for r,off in zip(rows,start):
  if not r['pairs']:continue
  weight=1/(len(rootRows)*rootRows[r['root']]*len(r['pairs']))
  for p in r['pairs']:
   q=len(base);base.append(p['baseDelta']);w.append(weight);kind.append(bool(p['positive']))
   for path,sgn in ((p['preferred'],1),(p['other'],-1)):
    for aa,bb in zip(path,path[1:]):
     a,b=off+aa,off+bb;key=(a,b)
     if key not in pairIds:
      pairIds[key]=len(pairFeatures);pairFeatures.append(np.outer(A[a,0],A[b,1]).reshape(64))
     ip.append(q);jp.append(pairIds[key]);vp.append(sgn)
     ia.extend([q,q]);ja.extend([a,b]);va.extend([.5*sgn,.5*sgn])
 w=np.asarray(w,dtype=np.float64);kind=np.asarray(kind,dtype=bool)
 assert kind.any() and (~kind).any() and abs(w.sum()-1)<1e-8
 for s in [True,False]:w[kind==s]*=.5/w[kind==s].sum()
 base=np.asarray(base,dtype=np.float64)
 pairs=np.asarray(pairFeatures,dtype=np.float64)
 cp=sparse.csr_matrix((vp,(ip,jp)),shape=(len(base),len(pairs)));ca=sparse.csr_matrix((va,(ia,ja)),shape=(len(base),len(arcs)))
 cp.eliminate_zeros();ca.eliminate_zeros()
 return mu,base,w,kind,[(pairs,cp),(arcs,ca)],{'rows':len(rows),'rootsWithComparisons':len(rootRows),'arcs':len(arcs),'distinctPairFeatures':len(pairs),'comparisons':len(base),'positiveComparisons':int(kind.sum()),'weightMass':[float(w[kind].sum()),float(w[~kind].sum())]}
def fit(X,C,b,w):
 def objective(a):
  t=np.tanh(2*(X@a));margin=b+C@(.5*t)
  loss=np.dot(w,np.logaddexp(0,-margin))+.01*np.dot(a,a)
  g=-w*special.expit(-margin);grad=X.T@((C.T@g)*(1-t*t))+.02*a
  return float(loss),grad
 # Deterministic finite differences on bounded subset of training comparisons, no held.
 n=min(256,len(b));cs=C[:n].tocsc();j=np.flatnonzero(np.diff(cs.indptr));xs=X[j];cs=C[:n,j].tocsr();bs=b[:n];ws=w[:n];ws=ws/ws.sum()
 def small(a):
  t=np.tanh(2*(xs@a));m=bs+cs@(.5*t);v=np.dot(ws,np.logaddexp(0,-m))+.01*np.dot(a,a);g=-ws*special.expit(-m);return float(v),xs.T@((cs.T@g)*(1-t*t))+.02*a
 test=np.linspace(-.11,.13,64);f,g=small(test);eps=1e-5
 err=max(abs((small(test+eps*np.eye(64)[i])[0]-small(test-eps*np.eye(64)[i])[0])/(2*eps)-g[i])for i in range(64))
 assert err<1e-7,err
 init=np.zeros(64,dtype=np.float64);before=objective(init)[0]
 r=optimize.minimize(objective,init,jac=True,method='L-BFGS-B',bounds=[(-2,2)]*64,options={'maxiter':100,'ftol':1e-8,'gtol':1e-8,'maxls':20})
 assert np.isfinite(r.x).all() and r.fun<=before and (abs(r.x)<=2+1e-12).all()
 frozen=r.x.astype(np.float32);after=objective(frozen.astype(np.float64))[0]
 return frozen,{'before':before,'after':after,'iterations':int(r.nit),'success':bool(r.success),'status':int(r.status),'message':str(r.message),'gradientCheckMaxAbs':err}
if __name__=='__main__':
 out={}
 for policy in ['6101','7103','rounded']:
  for k in range(3):
   tag=f'fit-{policy}-outer{k}';mu,b,w,kind,models,stats=build(tag);print(tag,stats,flush=True);out[tag]={'stats':stats,'fits':{}}
   for name,(X,C) in zip(['pair','arc'],models):
    coeff,info=fit(X,C,b,w);means=mu.astype(np.float32)
    cfg={'weights':coeff.tolist(),'meanL':means[0].tolist(),'meanR':means[1].tolist(),'mode':name}
    p=P/f'{tag}-{name}-config.json';p.write_text(json.dumps(cfg,separators=(',',':'))+'\n')
    out[tag]['fits'][name]={**info,'configSHA256':hashlib.sha256(p.read_bytes()).hexdigest()}
    print(tag,name,info,flush=True)
 json.dump({'scope':'Both matched heads fixed 64 coefficients, frozen pair preferences, no outer predictions or labels. Same training rows/means/comparison weights/optimizer, finite differences verified. Fit-only.','pools':out},open('fit-aggregate.json','w'),indent=2)
