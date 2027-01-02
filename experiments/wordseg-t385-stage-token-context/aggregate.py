import json,numpy as np
r=json.load(open('synthetic-counts-private.json'));groups=list(r.pop('groups').values());assert len(groups)==230
def f(t):return 2*t[:,0]/(t[:,1]+t[:,2])
def calc(s,subset):
 x=np.array([q['counts']for q in subset],dtype=np.int64);w=f(x.sum(axis=0));rng=np.random.default_rng(38401);ds=[]
 for i in range(10000):
  q=f(x[rng.integers(0,len(x),len(x))].sum(axis=0));ds.append([q[2]-q[0],q[3]-q[0],q[3]-q[2]])
 ci=(np.quantile(ds,[.025,.975],axis=0)*100).tolist();a=s['arms']
 marker=[q['negativeMarkerTP']/q['negativeMarkerGold']for q in a]
 return {'groups':len(x),'wordF1':w.tolist(),'wordDeltaPPvsBase':((w[2:]-w[0])*100).tolist(),'stageMinusControlPP':float((w[3]-w[2])*100),'pairedWordCI95PP':ci,'ciColumns':['local-base','stage-base','stage-local'],'negativeMarkerRecall':marker,'fpReduction':[(a[0]['negativeWhole']-a[j]['negativeWhole'])/a[0]['negativeWhole']for j in [2,3]]}
r['pooledMetrics']=calc(r['total'],groups);r['freshMetrics']=calc(r['byPool']['T387'],[q for q in groups if q['pool']=='T387'])
p=r['pooledMetrics'];n=r['freshMetrics']
gate=bool(all(z['wordDeltaPPvsBase'][i]>0 and z['negativeMarkerRecall'][i+2]>z['negativeMarkerRecall'][0]for z in [p,n]for i in [0,1]) and p['pairedWordCI95PP'][0][1]>0 and n['pairedWordCI95PP'][0][1]>0 and p['fpReduction'][1]>=.7 and n['fpReduction'][1]>=.7 and all(s['route'][1]['newNegativeWhole']==0 and s['route'][1]['lostTrueWhole']==0 and s['arms'][3]['positiveWhole']>=s['arms'][0]['positiveWhole']for s in [r['total']]+r['byFold']+list(r['byPool'].values())))
r['gate']=gate
open('synthetic-aggregate.json','w').write(json.dumps(r,indent=2)+'\n')
print(json.dumps({'total':r['total'],'fresh':r['byPool']['T387'],'pooledMetrics':p,'freshMetrics':n,'gate':gate},indent=2))
