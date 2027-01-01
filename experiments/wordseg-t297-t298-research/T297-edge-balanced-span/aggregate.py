import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(x.sum(axis=0))
# Confirm identical pre-existing comparator tallies, not scores retroactively reselected.
orig=np.array(json.load(open('../T289-balanced-span-hardness/result-aggregate.json'))['counts'])
assert np.array_equal(x.sum(axis=0)[:,:2],orig)
rng=np.random.default_rng(29701);delta=[]
for i in range(10000):
 s=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(s)
 delta.append([(a[:,2]-a[:,0]).mean(),(b[:,2]-b[:,0]).mean(),(a[:,2]-a[:,1]).mean(),(b[:,2]-b[:,1]).mean()])
ci=(np.quantile(delta,[.025,.975],axis=0)*100).tolist()
result={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['T278','T289','T297'],'counts':x.sum(axis=0).tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaVsT278PP':((r[:,2]-r[:,0])*100).tolist(),'oovDeltaVsT278PP':((o[:,2]-o[:,0])*100).tolist(),'wordDeltaVsT289PP':((r[:,2]-r[:,1])*100).tolist(),'oovDeltaVsT289PP':((o[:,2]-o[:,1])*100).tolist(),'meanPairedClusterBootstrap95PP':ci,'ciColumns':['word vs T278','oov vs T278','word vs T289','oov vs T289']}
result['gate']=bool(((o[:,2]-o[:,0])>0).all() and ((o[:,2]-o[:,1])>0).all() and ci[0][1]>0 and ci[0][3]>0 and ((r[:,2]-r[:,0])>=-.001).all() and ((r[:,2]-r[:,1])>=-.001).all())
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
