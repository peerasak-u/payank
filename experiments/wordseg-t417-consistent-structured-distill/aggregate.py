import json,numpy as np
r=json.load(open('certificate-counts-private.json'))
A=np.array(list(r['groups'].values()),dtype=np.int64)
def met(c):
 c=np.asarray(c,dtype=float)
 return np.stack([200*c[...,0]/(c[...,1]+c[...,2]),100*c[...,3]/c[...,4],100*c[...,5]/c[...,6],c[...,7],c[...,8]],axis=-1)
T=A.sum(axis=0);M=met(T);rng=np.random.default_rng(41701);boot=[]
for _ in range(10000):
 z=met(A[rng.integers(0,len(A),len(A))].sum(axis=0))[2];boot.append(np.stack([z[2]-z[b]for b in [0,1,3]],axis=0))
I=np.percentile(boot,[2.5,97.5],axis=0)
comparisons=[]
for j,b in enumerate([0,1,3]):
 d=M[2,2]-M[2,b]
 c={'wordPoint':bool(d[0]>=.05),'wordCI':bool(I[0,j,0]>0),'oovPoint':bool(d[1]>=0),'oovCI':bool(I[0,j,1]>=0),'bothSeedsWordNonloss':bool(np.all(M[:2,2,0]-M[:2,b,0]>=0)),'bothSeedsOOVNonloss':bool(np.all(M[:2,2,1]-M[:2,b,1]>=0))}
 comparisons.append({'comparison':'J-vs-'+r['arms'][b],'delta':d.tolist(),'pairedRoot95CI':[I[0,j].tolist(),I[1,j].tolist()],'checks':c,'pass':all(c.values())})
pools=[]
for k in range(3):
 q=met(np.array(r['totals'])[2,k])
 for b in [0,1,3]:
  d=q[2]-q[b];c={'wordNonloss':bool(d[0]>=0),'oovNonloss':bool(d[1]>=0),'shortNonloss':bool(d[2]>=0),'missNonincrease':bool(d[4]<=0),'totalErrorsNonincrease':bool(d[3]+d[4]<=0)}
  pools.append({'outer':k,'comparison':'J-vs-'+r['arms'][b],'delta':d.tolist(),'checks':c,'pass':all(c.values())})
out={'metricsOrder':['WordF1','longRawOOVRecall','shortRecall','extraCuts','missedCuts'],'rootCount':len(A),'policyMetrics':M.tolist(),'policies':r['pol'],'arms':r['arms'],'comparisons':comparisons,'pools':pools,'pass':all(x['pass']for x in comparisons+pools),'parity':r['parity']}
out['status']='PASS; await separate root approval' if out['pass'] else 'FAIL; stop before outer'
open('certificate-aggregate.json','x').write(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items()if k not in ('parity',)},indent=2))
