import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)[:,0]
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,4]==3933) and np.all(tot[:,2]==80696)
prior=json.load(open('../T342-seed-soup/result-aggregate.json'))
assert np.array_equal(tot[0],prior['counts'][1][0])
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(34801);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([a[1]-a[0],b[1]-b[0]])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json')); assert all(v['bytes']==json.load(open('../T342-seed-soup/pack-aggregate.json'))[k]['bytes'] for k,v in pk.items() if v['arm']=='base')
cap=all(v['bytes']<100000 for v in pk.values())
result={'rows':d['rows'],'clusters':len(x),'arms':['T278-rounded','T346-rounded'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':float((r[1]-r[0])*100),'oovDeltaPP':float((o[1]-o[0])*100),'pairedClusterBootstrap95PP':ci.tolist(),'packageSizeRanges':{arm:[min(v['bytes']for v in pk.values()if v['arm']==arm),max(v['bytes']for v in pk.values()if v['arm']==arm)]for arm in ('base','word')},'allFoldCap':cap,'T342BaseExact':True,'gate':bool(r[1]>r[0] and o[1]>o[0] and (ci[0]>0).all() and cap),'descriptiveT342RoundedNaturalWordF1':prior['wordF1'][1][2],'descriptiveT342RoundedNaturalOOV':prior['longRawOOVRecall'][1][2]}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
