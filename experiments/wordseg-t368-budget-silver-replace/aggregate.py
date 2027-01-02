import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)[:,0]
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,4]==3933) and np.all(tot[:,2]==80696)
prior=json.load(open('../T342-seed-soup/result-aggregate.json'));assert np.array_equal(tot[:2],np.array(prior['counts'][1])[[0,2]])
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(36801);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([a[2]-a[:2],b[2]-b[:2]])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));prev=json.load(open('../T342-seed-soup/pack-aggregate.json'))
for k,v in pk.items():
 if v['arm']!='replace':assert v['bytes']==prev[k.replace('natural','new')]['bytes']
cap=all(v['bytes']<100000 for v in pk.values())
result={'rows':d['rows'],'clusters':len(x),'arms':['T278-rounded','T341-natural-rounded','T368-replace-rounded'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[2]-r[:2])*100).tolist(),'oovDeltaPP':((o[2]-o[:2])*100).tolist(),'pairedClusterBootstrap95PP':{'axes':['low_high','word_oov','base_natural'],'values':ci.tolist()},'packageSizeRanges':{arm:[min(v['bytes']for v in pk.values()if v['arm']==arm),max(v['bytes']for v in pk.values()if v['arm']==arm)]for arm in ('base','natural','replace')},'allFoldCap':cap,'priorExact':True,'gate':bool(r[2]>r[1] and ci[0,0,1]>0 and o[2]>=o[1] and cap)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
