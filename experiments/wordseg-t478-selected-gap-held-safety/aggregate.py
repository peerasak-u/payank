import json,numpy as np
x=json.load(open('counts-private.json'));names=['F0','6101','7103'];authors=['A','B','C','D']
def f1(x):return np.divide(200*x[...,0],2*x[...,0]+x[...,1]+x[...,2],out=np.zeros_like(x[...,0],dtype=float),where=(2*x[...,0]+x[...,1]+x[...,2])!=0)
rr=list(x['roots'].values());c=np.array([[r[n]for n in names]for r in rr],dtype=float);assert np.array_equal(c.sum(0),np.array([x['counts'][n]for n in names]))
pooled=f1(c.sum(0));fold=np.array([c[[r['author']==a for r in rr]].sum(0)for a in authors])
rng=np.random.default_rng(47801);boot=[]
for _ in range(10000):
 f=f1(c[rng.integers(len(c),size=len(c))].sum(0));boot.append(float((f[1:]-f[0]).mean()))
delta=pooled[1:]-pooled[0];ci=np.quantile(boot,[.025,.975]);gate=(delta>=.5).all()and ci[0]>0 and(f1(fold[:,1:])>=f1(fold[:,:1])).all()and(fold[:,1:,1:3]<=fold[:,:1,1:3]).all()
out={'scope':'selected-gap held synthetic only, not word F1, no model selection or external certificate','names':names,'authors':authors,'pooledF1':pooled.tolist(),'counts':c.sum(0).tolist(),'authorCounts':fold.tolist(),'authorF1':f1(fold).tolist(),'delta':delta.tolist(),'meanDelta':float(delta.mean()),'ci95':ci.tolist(),'metricGate':bool(gate),'checks':x['checks']}
json.dump(out,open('result-aggregate.json','x'),indent=2);print(out)
