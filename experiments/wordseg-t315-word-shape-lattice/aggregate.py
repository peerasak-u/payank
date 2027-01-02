import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64);assert d['rows']==8445 and len(x)==7513
t=x.sum(axis=0);base=json.load(open('../T278-nested-distill-oof/strict-aggregate.json'))['metrics'];oov=json.load(open('../T278-nested-distill-oof/oov-aggregate.json'))['arms']
for j,s in enumerate([6101,7103]):
 q=base[str(s)]['weighted'];a=next(r for r in oov if r['seed']==s and r['arm']=='weighted')['groups']['rawOOV']
 assert np.array_equal(t[j,0],np.array([q['TP'],q['predictedSpans'],q['goldSpans'],a['tpLong'],a['goldLong']]))
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(t);rng=np.random.default_rng(31501);delta=[]
for i in range(10000):
 v=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(v);delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean()])
ci=np.quantile(delta,[.025,.975],axis=0)*100;speed=json.load(open('speed-aggregate.json'));modelCap=speed['incrementalModuleBrotliBytes']+speed['coefficientBytes']<=5000;speedCap=all(s['pairedMedianRatio']<=2 for s in speed['speed'])
out={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['T278','learned_shape_lattice'],'counts':t.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1]-r[:,0])*100).tolist(),'oovDeltaPP':((o[:,1]-o[:,0])*100).tolist(),'meanPairedClusterBootstrap95PP':ci.tolist(),'gate':bool(((r[:,1]-r[:,0])>=.001).all() and ci[0,0]>0 and ((o[:,1]-o[:,0])>=-.001).all() and modelCap and speedCap),'modelCap':modelCap,'speedCap':speedCap,'T278BaselineExact':True,'selection':json.load(open('selection-aggregate.json'))}
open('result-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
