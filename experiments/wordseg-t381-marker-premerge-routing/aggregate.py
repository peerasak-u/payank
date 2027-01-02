import json,numpy as np
r=json.load(open('synthetic-counts-private.json'));x=np.array(list(r.pop('groups').values()),dtype=np.int64);assert len(x)==122
def f(t):return 2*t[:,0]/(t[:,1]+t[:,2])
w=f(x.sum(axis=0));rng=np.random.default_rng(38101);ds=[]
for i in range(10000):
 q=f(x[rng.integers(0,len(x),len(x))].sum(axis=0));ds.append(q[2]-q[0])
ci=(np.quantile(ds,[.025,.975])*100).tolist();a=r['total']['arms'];fpReduction=(a[0]['negativeWhole']-a[2]['negativeWhole'])/a[0]['negativeWhole']
marker=[q['negativeMarkerTP']/q['negativeMarkerGold']for q in a]
gate=bool(w[2]>w[0] and ci[0]>0 and marker[2]>marker[0] and fpReduction>=.7 and r['total']['newNegativeWhole']==0 and r['total']['lostTrueWhole']==0 and all(q['arms'][2]['positiveWhole']>=q['arms'][0]['positiveWhole']for q in r['byFold']+list(r['byPool'].values())))
out={**r,'groups':len(x),'wordF1':w.tolist(),'wordDeltaPP':float((w[2]-w[0])*100),'pairedWordCI95PP':ci,'negativeMarkerRecall':marker,'falseWholeReduction':fpReduction,'gate':gate}
open('synthetic-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
