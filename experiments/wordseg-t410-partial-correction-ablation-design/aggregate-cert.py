import json,numpy as np
r=json.load(open('certificate-counts-private.json'))
A=np.array(list(r['groups'].values()),dtype=np.int64)
def met(c):
 c=np.asarray(c,dtype=float)
 return np.stack([200*c[...,0]/(c[...,1]+c[...,2]),100*c[...,3]/c[...,4],100*c[...,5]/c[...,6],c[...,7],c[...,8],100*c[...,9]/c[...,10]],axis=-1)
T=A.sum(axis=0);M=met(T);rng=np.random.default_rng(41001);boot=[]
for _ in range(10000):
 z=met(A[rng.integers(0,len(A),len(A))].sum(axis=0))[2];boot.append(np.stack([z[a]-z[b]for a in [2,3]for b in [0,1]],axis=0))
I=np.percentile(boot,[2.5,97.5],axis=0)
comparisons=[];checks={}
for j,(a,b) in enumerate([(2,0),(2,1),(3,0),(3,1)]):
 name=r['arms'][a]+'-vs-'+r['arms'][b];d=M[2,a]-M[2,b]
 c={'word_point':bool(d[0]>=0 if b==0 else d[0]>0),'word_ci':bool(I[0,j,0]>=-.10 if b==0 else I[0,j,0]>0),'oov_point':bool(d[1]>=0),'oov_ci':bool(I[0,j,1]>=0 if b==1 else True),'short_nonloss':bool(d[2]>=0),'extra_nonincrease':bool(d[3]<=0),'miss_nonincrease':bool(d[4]<=0),'bothSeedsPositiveVsOld':bool(np.all(M[:2,a,0]-M[:2,1,0]>0))}
 comparisons.append({'comparison':name,'delta':d.tolist(),'pairedRoot95CI':[I[0,j].tolist(),I[1,j].tolist()],'checks':c,'pass':all(c.values())})
pools=[]
for k in range(3):
 q=met(np.array(r['totals'])[2,k])
 for a in [2,3]:
  for b in [0,1]:
   d=q[a]-q[b];c={'word_nonloss':bool(d[0]>=0),'oov_nonloss':bool(d[1]>=0),'short_nonloss':bool(d[2]>=0),'extra_nonincrease':bool(d[3]<=0),'miss_nonincrease':bool(d[4]<=0)}
   pools.append({'outerExcluded':k,'comparison':r['arms'][a]+'-vs-'+r['arms'][b],'delta':d.tolist(),'checks':c,'pass':all(c.values())})
out={'metricsOrder':['WordF1','commonLongRawOOV','shortRecall','extraCuts','missedCuts','actualArmLongRawOOV'],'rootCount':len(A),'policyMetrics':M.tolist(),'policies':r['pol'],'arms':r['arms'],'comparisons':comparisons,'pools':pools,'pass':all(x['pass']for x in comparisons+pools),'parity':r['parity']}
out['status']='PASS' if out['pass'] else 'FAIL: stop before outer scoring'
open('certificate-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k not in ('pools','parity')},indent=2))
