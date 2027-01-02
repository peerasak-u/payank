import json,numpy as np
d=json.load(open('counts-private.json'));ks=['oldPositions','keep','oldCuts','reviewCuts','add','remove','newPositions','newCuts'];x=np.array([[r[k] for k in ks] for r in d['rows']],dtype=np.int64)
def stats(a):
 return np.array([100*a[2]/a[1],100*a[3]/a[1],100*a[7]/a[6],100*(a[3]-a[2])/a[1],100*(a[7]/a[6]-a[3]/a[1])])
z=x.sum(0);r=stats(z);rng=np.random.default_rng(33401);boot=np.array([stats(x[rng.integers(0,len(x),len(x))].sum(0)) for _ in range(10000)])
out={'pairedRows':len(x),'excluded':d['excluded'],'counts':dict(zip(ks,z.tolist())),'oldCutPct':r[0],'reviewedOldCutPct':r[1],'newCutPct':r[2],'reviewOldDeltaPP':r[3],'newVersusReviewedOldPP':r[4],'reviewOldDeltaCI95':np.quantile(boot[:,3],[.025,.975]).tolist(),'newVersusReviewedOldCI95':np.quantile(boot[:,4],[.025,.975]).tolist(),'scope':'Matched length descriptive old-v13 training vs blind reviewed old same gaps and new natural wiki sample; no model or official data.'}
open('result-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
