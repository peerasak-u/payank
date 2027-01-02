import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,:,4]==3933) and np.all(tot[:,:,2]==80696)
prior=json.load(open('../T274-width-oof/strict-span-aggregate.json'));oo=json.load(open('../T274-width-oof/oov-aggregate.json'))
for i,s in enumerate((6101,7103)):
 a=next(v for v in prior['arms']if v['width']==20 and v['seed']==s);b=next(v for v in oo['arms']if v['width']==20 and v['seed']==s)['groups']['rawOOV']
 assert np.array_equal(tot[i,0],[a['tp'],a['pred'],a['gold'],b['tpLong'],b['goldLong']])
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(37701);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean()])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));cap=all(v['bytes']<100000 for v in pk.values());speed=json.load(open('speed-aggregate.json'));ratios=[v['pairedRatio']['chain'] for v in speed['out']]
result={'rows':d['rows'],'clusters':len(x),'arms':['T274-hard-b20','T377-distance-chain'],'seeds':[6101,7103],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1]-r[:,0])*100).tolist(),'oovDeltaPP':((o[:,1]-o[:,0])*100).tolist(),'pairedClusterBootstrap95PP':ci.tolist(),'packageSizeRange':[min(v['bytes']for v in pk.values()),max(v['bytes']for v in pk.values())],'chainParams':24,'chainFloat32Bytes':96,'pairedSpeedRatios':ratios,'gate':bool((r[:,1]>r[:,0]).all() and ci[0,0]>0 and (o[:,1]-o[:,0]>=-.001).all() and cap and max(ratios)<=1.25)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
