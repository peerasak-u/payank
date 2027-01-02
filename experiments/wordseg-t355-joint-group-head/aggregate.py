import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,:,4]==3933) and np.all(tot[:,:,2]==80696)
prior=json.load(open('../T341-combined-natural-nested/result-aggregate.json'))
assert np.array_equal(tot[:,0],np.array(prior['counts'])[:,2])
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(35501);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean()])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));cap=all(v['bytes']<100000 for v in pk.values());speed=json.load(open('speed-aggregate.json'));ratios=[v['pairedRatio']['joint'] for v in speed['out']]
result={'rows':d['rows'],'clusters':len(x),'arms':['T341-natural','T355-joint'],'seeds':[6101,7103],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1]-r[:,0])*100).tolist(),'oovDeltaPP':((o[:,1]-o[:,0])*100).tolist(),'pairedClusterBootstrap95PP':ci.tolist(),'packageSizeRange':[min(v['bytes']for v in pk.values()),max(v['bytes']for v in pk.values())],'headParams':73,'headFloat32Bytes':292,'pairedSpeedRatios':ratios,'gate':bool((r[:,1]>r[:,0]).all() and ci[0,0]>0 and (o[:,1]-o[:,0]>=-.001).all() and cap and max(ratios)<=2)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
