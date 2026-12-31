import json,sys,collections,numpy as np
from sklearn.metrics import accuracy_score,roc_auc_score
r=collections.defaultdict(list)
for l in open(sys.argv[1]):
 g,*x=json.loads(l);r[g].append(x)
def arr(a):
 z=np.array(a,float);y=z[:,0].astype(int);keys=[tuple(x.astype(int))for x in z[:,1:4]];c=collections.Counter((k,v)for k,v in zip(keys,y));w=np.array([min(c[k,0],c[k,1])/c[k,v]for k,v in zip(keys,y)])
 return z,y,w,keys,c
A={g:arr(x)for g,x in r.items()}
def measure(a,p,t):
 z,y,w,keys,c=a;groups=collections.defaultdict(list)
 for i,k in enumerate(keys):groups[k].append(i)
 a=[]
 for k,ix in groups.items():
  if len(set(y[ix]))<2:continue
  a.append((roc_auc_score(y[ix],p[ix]),min(c[k,0],c[k,1])))
 return {'n':len(y),'trueMerge':int(y.sum()),'trueCut':int((1-y).sum()),'focalJoin':int(z[:,4].sum()),'balancedAUC':roc_auc_score(y,p,sample_weight=w),'withinStratumAUC':float(np.average([v for v,m in a],weights=[m for v,m in a])),'balancedAccuracy':accuracy_score(y,p>=t,sample_weight=w),'unweightedAUC':roc_auc_score(y,p),'focalRecall':float((p[z[:,4]>0]>=t).mean()),'strataWithBoth':len(a)}
out={}
for name,j in [('positive_loglikelihood',5),('wordness_logratio',6),('origin_mixture',7)]:
 a=A['fit'];p=a[0][:,j];th=max(np.linspace(np.quantile(p,.02),np.quantile(p,.98),101),key=lambda t:accuracy_score(a[1],p>=t,sample_weight=a[2]));out[name]={'threshold':float(th),'fit':measure(a,p,th)}
winner=max(out,key=lambda k:out[k]['fit']['balancedAUC'])
for name,j in [('positive_loglikelihood',5),('wordness_logratio',6),('origin_mixture',7)]:
 a=A['held'];out[name]['held']=measure(a,a[0][:,j],out[name]['threshold'])
result={'fitWinner':winner,'arms':out,'scope':'T26 fit/held true one gold token internal Payank syllable split vs two adjacent gold tokens, same legal syllable split position; geometry-balanced by whole length, syllable count, split position. Frozen grammar mean raw per-stream log likelihood (include EOS), subtract constituent scores; fit threshold equivalent per-word penalty. No token context/official benchmark.'}
open('merge-split-aggregate.json','w').write(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
