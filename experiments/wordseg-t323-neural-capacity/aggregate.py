import numpy as np,json,pathlib
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(x.sum(axis=0));rng=np.random.default_rng(30401);delta=[]
for i in range(10000):
 s=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(s);delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean()])
result={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['T274-b18','context32_25pct','CNN32-only','CNN16-only-matched-fallback'],'counts':x.sum(axis=0).tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1:]-r[:,0:1])*100).tolist(),'oovDeltaPP':((o[:,1:]-o[:,0:1])*100).tolist(),'meanPairedClusterBootstrap95PP':(np.quantile(delta,[.025,.975],axis=0)*100).tolist()}
baseline=json.load(open('../T274-width-oof/strict-span-aggregate.json'))['arms']
expected=[(v['tp'],v['pred'],v['gold'])for v in baseline if v['width']==18]
assert x.sum(axis=0)[:,0,:3].tolist()==[list(v)for v in expected],(x.sum(axis=0)[:,0,:3].tolist(),expected)
priorOOV=json.load(open('../T274-width-oof/oov-aggregate.json'))['arms']
expectedOOV=[(v['groups']['rawOOV']['tpLong'],v['groups']['rawOOV']['goldLong'])for v in priorOOV if v['width']==18]
assert x.sum(axis=0)[:,0,3:].tolist()==[list(v)for v in expectedOOV]
result['exactB18BaselineWordAndLongOOVCounts']=True
result['CNN32vs16WordDeltaPP']=((r[:,2]-r[:,3])*100).tolist()
result['CNN32vs16OOVDeltaPP']=((o[:,2]-o[:,3])*100).tolist()
result['gate']=bool(((r[:,1]-r[:,0])>0).all() and result['meanPairedClusterBootstrap95PP'][0][0]>0 and ((o[:,1]-o[:,0])>=-.001).all())
result['cnnArtifactBytes']={p.name:p.stat().st_size for p in pathlib.Path('.').glob('fit*-expert-private.npz')}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
