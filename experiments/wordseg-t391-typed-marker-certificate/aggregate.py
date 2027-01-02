import numpy as np,json
d=json.load(open('result-counts-aggregate.json'));g=json.load(open('group-counts-private.json'))
rng=np.random.default_rng(39101)
def word(x):return 2*x[...,0]/(x[...,1]+x[...,2])
def calc(s,which):
 arr=np.asarray([v[which]for v in g.values()if np.asarray(v[which]).sum()>0],dtype=np.int64)
 if not len(arr):raise RuntimeError('empty')
 n=[]
 for _ in range(10000):
  q=word(arr[rng.integers(0,len(arr),len(arr))].sum(axis=0));n.append((q[1]-q[0])*100)
 ci=np.quantile(n,[.025,.975]).tolist()
 w=word(arr.sum(axis=0))*100
 s['wordF1Pct']=w.tolist();s['wordDeltaPP']=float(w[1]-w[0]);s['pairedWordCI95PP']=ci
 s['reachableFPCorrectionPct']=100*s['fixedReachableFP']/s['reachableFP'] if s['reachableFP'] else 0
 s['allNativeFPCorrectionPct']=100*s['fixedReachableFP']/s['allNativeFP'] if s['allNativeFP'] else 0
 s['negativeMarkerRecallPct']=[100*a['negativeMarkerTP']/a['negativeMarkerGold']for a in s['arms']]
 return bool(s['reachableFPCorrectionPct']>=70 and s['newFP']==0 and s['lostTrue']==0 and s['lostExactMarker']==0 and ci[0]>0 and s['negativeMarkerRecallPct'][1]>s['negativeMarkerRecallPct'][0])
d['pooledGate']=calc(d['total'],'counts');d['freshGate']=calc(d['byPool']['T389'],'freshCounts')
d['supportPass']=bool(d['freshRows']>=100 and d['total']['reachableFP']>=36 and d['byPool']['T389']['reachableFP']>=15 and all(s['reachableFP']>=12 for s in d['byFold']))
d['gate']=bool(d['pooledGate'] and d['freshGate'] and d['supportPass'])
d['runtimeMeasured']=False
open('result-aggregate.json','w').write(json.dumps(d,indent=2)+'\n')
print(json.dumps({k:d[k]for k in ('total','pooledGate','freshGate','supportPass','gate','freshRows','oldRows')},indent=2));print('fresh',json.dumps(d['byPool']['T389']))
