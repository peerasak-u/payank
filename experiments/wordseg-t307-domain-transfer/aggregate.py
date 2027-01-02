import json,numpy as np
d=json.load(open('counts-private.json'))
rng=np.random.default_rng(30701)
out={}
for name,o in d.items():
 x=np.array(list(o['groups'].values()),dtype=np.int64)
 def rate(a):return a[...,0]*200/(a[...,1]+a[...,2])
 c=x.sum(0);r=rate(c);delta=r[:,1]-r[:,0]
 boot=[]
 for i in range(5000):
  z=rate(x[rng.integers(0,len(x),len(x))].sum(0));boot.append((z[:,1]-z[:,0]).mean())
 out[name]=dict(rows=o['rows'],clusters=len(x),seeds=[6101,7103],arms=['domain-excluded','matched-removal'],counts=c.tolist(),wordF1=r.tolist(),matchedBenefitPP=delta.tolist(),meanPairedClusterBootstrap95PP=np.quantile(boot,[.025,.975]).tolist())
print(json.dumps(out,indent=2));open('result-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
