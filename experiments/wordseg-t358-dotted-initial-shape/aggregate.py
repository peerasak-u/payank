import json,numpy as np
d=json.load(open('group-counts-private.json'));x=np.array(list(d.pop('groups').values()));assert d['rows']==8445 and len(x)==7513
a=x.sum(axis=0)
def rate(x):return np.stack([2*x[:,0]/(x[:,1]+x[:,2]),x[:,3]/x[:,4],x[:,5]/x[:,6]],axis=1)
r=rate(a);rng=np.random.default_rng(35801);ds=[]
for i in range(10000):
 q=rate(x[rng.integers(0,len(x),len(x))].sum(axis=0));ds.append(q[1]-q[0])
ci=np.quantile(ds,[.025,.975],axis=0)*100;pk=json.load(open('package-aggregate.json'));speed=json.load(open('speed-aggregate.json'))
res={**d,'clusters':len(x),'arms':['base','genericInitials'],'counts':a.tolist(),'rates':{'word':r[:,0].tolist(),'oov':r[:,1].tolist(),'abbrRecall':r[:,2].tolist()},'deltaPP':((r[1]-r[0])*100).tolist(),'pairedRootBootstrap95PP':ci.tolist(),'speed':speed,'packageSizes':[q['new']for q in pk],'gate':bool(r[1,0]>r[0,0] and ci[0,0]>0 and r[1,1]>=r[0,1] and max(q['new']for q in pk)<=100000 and speed['ratio']<=1.1)}
open('result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
