import json,numpy as np
x=json.load(open('counts-private.json'));arms=['C4','C16','F4','F16','P16']; seeds=['6101','7103']; K=x['K']
def metrics(c):
 c=np.asarray(c,dtype=float);a=lambda k:c[...,K[k]];div=lambda n,d:np.divide(n,d,out=np.zeros_like(n,dtype=float),where=d!=0)
 return {'word':100*div(2*a('wtp'),a('wpred')+a('wgold')), 'boundary':100*div(2*a('btp'),a('bpred')+a('bgold')),'oov':100*div(a('ovtp'),a('ovgold')),'short':100*div(a('stp'),a('sgold')),'gapAccuracy':100*div(a('gapCorrect'),a('gapN')),'bce':div(a('gapBCE'),a('gapN')), 'extra':a('extra'),'miss':a('miss'),'strictRows':a('rowN')}
arr=np.array([[[[x['result'][f'{f}:{s}:{a}'][p] for a in arms] for s in seeds]for f in range(3)]for p in ('fit','held')])
summ={p:{a:{s:{k:float(v)for k,v in metrics(arr[pi,:,si,ai,:].sum(axis=0)).items()}for si,s in enumerate(seeds)}for ai,a in enumerate(arms)}for pi,p in enumerate(('fit','held'))}
fold_metrics=[{a:{s:{k:float(v)for k,v in metrics(arr[1,f,si,ai,:]).items()}for si,s in enumerate(seeds)}for ai,a in enumerate(arms)}for f in range(3)]
roots=list(x['rootCounts'].values())
c=np.array([[[r[s][a] for a in arms]for s in seeds]for r in roots],dtype=np.float64)
assert np.allclose(c.sum(axis=0),arr[1].sum(axis=0))
rng=np.random.default_rng(44617); pairs=[('C16','C4'),('F4','C4'),('F16','C16'),('F16','F4'),('P16','C16'),('P16','F16')]
ms=['word','boundary','oov','short','gapAccuracy','bce']; d={a+'-'+b:{m:[]for m in ms}for a,b in pairs}
for _ in range(10000):
 ix=rng.integers(len(c),size=len(c));v=metrics(c[ix].sum(axis=0))
 for a,b in pairs:
  for m in ms:d[a+'-'+b][m].append(float((v[m][:,arms.index(a)]-v[m][:,arms.index(b)]).mean()))
z=metrics(c.sum(axis=0));cmp={}
for a,b in pairs:
 n=a+'-'+b; cmp[n]={m:{'mean':float((z[m][:,arms.index(a)]-z[m][:,arms.index(b)]).mean()),'seedDelta':[float(t)for t in z[m][:,arms.index(a)]-z[m][:,arms.index(b)]],'ci95':np.quantile(d[n][m],[.025,.975]).tolist()}for m in ms}
qualified={a:(cmp[a+'-C16']['word']['mean']>=1 and cmp[a+'-C16']['word']['ci95'][0]>0 and min(cmp[a+'-C16']['word']['seedDelta'])>0)for a in ('F16','P16')}
out={'scope':'reused train-only source-family folds; not official or independent, no candidate selection','seeds':seeds,'arms':arms,'rootCount':len(c),'overall':summ,'heldByFold':fold_metrics,'comparisons':cmp,'diagnosticTeacherAdvantage':qualified,'checks':x['checks']}
json.dump(out,open('result-aggregate.json','x'),indent=2)
print(json.dumps({'heldWord':{a:[summ['held'][a][s]['word']for s in seeds]for a in arms},'fitWord':{a:[summ['fit'][a][s]['word']for s in seeds]for a in arms},'comparisonWord':{a:v['word']for a,v in cmp.items()},'advantage':qualified},indent=2))
