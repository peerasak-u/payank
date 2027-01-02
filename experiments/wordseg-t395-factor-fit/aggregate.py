import numpy as np,json
r=json.load(open('synthetic-counts-private.json'));groups=list(r.pop('groups').values())
def word(v):return 2*v[:,0]/(v[:,1]+v[:,2])
def calc(scope,x):
 w=word(x.sum(axis=0));rng=np.random.default_rng(39501);ds=[]
 for i in range(10000):
  q=word(x[rng.integers(0,len(x),len(x))].sum(axis=0));ds.append([q[1]-q[0],q[2]-q[0],q[2]-q[1]])
 ci=(np.quantile(ds,[.025,.975],axis=0)*100).tolist()
 a=scope['arms'];out={'groups':len(x),'wordF1':w.tolist(),'wordPPVsBase':((w[1:]-w[0])*100).tolist(),'factorMinusControlPP':float((w[2]-w[1])*100),'pairedCI95PP':ci,'ciColumns':['control-base','factor-base','factor-control'],'exactReachableFPReduction':[z['reachableFPRemoved']/scope['exactKnownReachableFP']for z in a],'allFPReduction':[(a[0]['negativeWhole']-z['negativeWhole'])/a[0]['negativeWhole']for z in a],'A0Accuracy':[z['A0']/z['A0n'] if z['A0n'] else None for z in a],'A1Accuracy':[z['A1']/z['A1n'] if z['A1n'] else None for z in a],'interAccuracy':[z['interCorrect']/z['interKnown']for z in a]}
 return out
r['freshMetrics']=calc(r['total'],np.array([g['all']for g in groups],dtype=np.int64))
for pool in r['byPool']:
 r['byPool'][pool]['metrics']=calc(r['byPool'][pool],np.array([g['poolData'][pool]for g in groups if pool in g['poolData']],dtype=np.int64))
a=r['total']['arms'];m=r['freshMetrics']
r['gate']=bool(m['wordPPVsBase'][1]>0 and m['pairedCI95PP'][0][1]>0 and m['exactReachableFPReduction'][2]>=.7 and a[2]['A0']>=a[0]['A0'] and a[2]['A1']>=a[0]['A1'] and a[2]['newFP']==0 and a[2]['lostTP']==0 and a[2]['interCorrect']>a[0]['interCorrect'])
open('synthetic-aggregate.json','w').write(json.dumps(r,indent=2)+'\n');print(json.dumps({'freshMetrics':m,'byPool':{k:v['metrics']for k,v in r['byPool'].items()},'gate':r['gate']},indent=2))
