import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(x.sum(axis=0))
# Verify baseline counts exact across immutable single-patch arms and include descriptive comparisons.
prior={}
for name,folder in [('v16','T303-v16-oof'),('wiki','T336-wiki-reviewed-label-patch')]:
 d0=json.load(open(f'../{folder}/result-aggregate.json'));counts=np.asarray(d0['counts'],dtype=np.int64)
 assert d0['rows']==d['rows'] and d0['clusters']==len(x) and np.array_equal(counts[:,0],x.sum(axis=0)[:,0])
 rr,oo=rates(counts)
 prior[name]={'wordF1':rr[:,1].tolist(),'longRawOOVRecall':oo[:,1].tolist(),'combinedVsSingleWordDeltaPP':((r[:,1]-rr[:,1])*100).tolist(),'combinedVsSingleOOVDeltaPP':((o[:,1]-oo[:,1])*100).tolist()}
rng=np.random.default_rng(33701);delta=[]
for i in range(10000):
 s=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(s);delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean()])
result={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['baseline','combined'],'counts':x.sum(axis=0).tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1]-r[:,0])*100).tolist(),'oovDeltaPP':((o[:,1]-o[:,0])*100).tolist(),'meanPairedClusterBootstrap95PP':(np.quantile(delta,[.025,.975],axis=0)*100).tolist()}
result['descriptiveSinglePatchComparison']=prior
result['exactBaselinePriorCounts']=True
result['gate']=bool(((r[:,1]-r[:,0])>0).all() and result['meanPairedClusterBootstrap95PP'][0][0]>0 and ((o[:,1]-o[:,0])>=-.001).all())
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
