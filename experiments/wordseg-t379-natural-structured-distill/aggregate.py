import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)[:,0]
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,4]==3933) and np.all(tot[:,2]==80696)
prior=json.load(open('../T342-seed-soup/result-aggregate.json'));assert np.array_equal(tot[0],prior['counts'][1][2])
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(37901);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([a[2]-a[:2],b[2]-b[:2]])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));prev=json.load(open('../T342-seed-soup/pack-aggregate.json'))
for k,v in pk.items():
 if v['arm']=='base':assert v['bytes']==prev[k.replace('base','new')]['bytes']
cap=all(v['bytes']<100000 for v in pk.values())
u=np.array(list(json.load(open('group-unrounded-private.json'))['groups'].values()),dtype=np.int64).sum(axis=0);old=json.load(open('../T341-combined-natural-nested/result-aggregate.json'))
assert np.array_equal(u[:,0],np.asarray(old['counts'])[:,2])
ur,uo=rates(u)
result={'rows':d['rows'],'clusters':len(x),'arms':['T341-natural-rounded','plain-transfer-rounded','structured-transfer-rounded'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[2]-r[:2])*100).tolist(),'oovDeltaPP':((o[2]-o[:2])*100).tolist(),'pairedClusterBootstrap95PP':{'axes':['low_high','word_oov','base_plain'],'values':ci.tolist()},'packageSizeRanges':{arm:[min(v['bytes']for v in pk.values()if v['arm']==arm),max(v['bytes']for v in pk.values()if v['arm']==arm)]for arm in ('base','plain','structured')},'allFoldCap':cap,'priorExact':True,'unroundedPerSeed':{'counts':u.tolist(),'wordF1':ur.tolist(),'oovRecall':uo.tolist(),'structuredWordDeltaPP':((ur[:,2:]-ur[:,:2])*100).tolist(),'structuredOOVDeltaPP':((uo[:,2:]-uo[:,:2])*100).tolist()},'gate':bool((r[2]>r[:2]).all() and (ci[0,0,:]>0).all() and (o[2]>=o[:2]).all() and cap)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
