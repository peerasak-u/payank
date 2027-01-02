import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64);assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,:,4]==3933) and np.all(tot[:,:,2]==80696)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(35401);delta=[]
for i in range(10000):
 q=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(q);delta.append(np.stack([a[:,1]-a[:,0],b[:,1]-b[:,0]],axis=1))
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));sp=json.load(open('seed-pack-aggregate.json'));cap=all(v['bytes']<=100000 for v in pk.values())
res={'rows':d['rows'],'clusters':len(x),'modes':['6101','7103','rounded'],'arms':['natural','replace'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1]-r[:,0])*100).tolist(),'oovDeltaPP':((o[:,1]-o[:,0])*100).tolist(),'pairedClusterBootstrap95PP':{'axes':['lo_hi','6101_7103_rounded','word_oov'],'values':ci.tolist()},'soupPackageRange':[min(v['bytes']for v in pk.values()),max(v['bytes']for v in pk.values())],'seedPackageRange':[min(v['bytes']for v in sp.values()),max(v['bytes']for v in sp.values())],'gate':bool(r[2,1]>r[2,0] and ci[0,2,0]>0 and o[2,1]>=o[2,0] and cap)}
open('result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
