import json,numpy as np
r=json.load(open('teacher-cert-counts-private.json'))
A=np.array(list(r['groups'].values()),dtype=np.int64)
def metrics(c):
 c=np.asarray(c)
 return np.stack([200*c[...,0]/(c[...,1]+c[...,2]),100*c[...,3]/c[...,4],100*c[...,5]/c[...,6],c[...,7],c[...,8]],axis=-1)
tot=A.sum(axis=0);m=metrics(tot);d=m[1]-m[0]
rng=np.random.default_rng(40701);boot=[]
for _ in range(10000):
 z=metrics(A[rng.integers(0,len(A),len(A))].sum(axis=0));boot.append(z[1]-z[0])
lo,hi=np.percentile(boot,[2.5,97.5],axis=0)
pools=[]
for k,t in enumerate(r['totals']):
 q=metrics(t);v=q[1]-q[0]
 pool_checks={'word_nonloss':bool(v[0]>=0),'oov_nonloss':bool(v[1]>=0),'short_nonloss':bool(v[2]>=0),'miss_nonincrease':bool(v[4]<=0)}
 pools.append({'outerExcluded':k,'counts':t,'independent':q[0].tolist(),'factor':q[1].tolist(),'delta':v.tolist(),'checks':pool_checks,'pass':all(pool_checks.values())})
checks={'word_point':bool(d[0]>=.05),'word_ci_lower_gt0':bool(lo[0]>0),'oov_point':bool(d[1]>=.25),'oov_ci_lower_nonloss':bool(lo[1]>=0),'short_point_nonloss':bool(d[2]>=0),'miss_point_nonincrease':bool(d[4]<=0),'allPools':all(x['pass']for x in pools)}
out={'metricsOrder':['wordF1','longRawOOV','shortRecall','extraCuts','missedCuts'],'rootCount':len(A),'counts':tot.tolist(),'independent':m[0].tolist(),'factor':m[1].tolist(),'delta':d.tolist(),'pairedRoot95CI':[lo.tolist(),hi.tolist()],'pools':pools,'checks':checks,'pass':all(checks.values()),'parity':r['parity'],'status':'teacher gate '+('PASS'if all(checks.values())else'FAIL; stop before student')}
open('teacher-certificate-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items() if k!='pools' and k!='counts'},indent=2))
for p in pools:print(p['outerExcluded'],p['delta'],p['pass'])
