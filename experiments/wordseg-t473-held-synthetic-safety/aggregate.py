import json,numpy as np
x=json.load(open('counts-private.json'));arms=['F0','M'];seeds=['6101','7103'];authors=['A','B','C','D'];K=x['k']
def metrics(c):
 c=np.asarray(c,dtype=float);a=lambda k:c[...,K[k]];d=lambda n,v:np.divide(n,v,out=np.zeros_like(n,dtype=float),where=v!=0)
 return {'word':100*d(2*a('wtp'),a('wpred')+a('wgold')),'boundary':100*d(2*a('btp'),a('bpred')+a('bgold')),'short':100*d(a('stp'),a('sgold')),'extra':a('extra'),'miss':a('miss'),'trustedGapF1':100*d(2*a('knownTP'),a('knownPred')+a('knownGold')),'trustedGapAccuracy':100*d(a('knownCorrect'),a('knownN'))}
counts=np.array([[[x['results'][f'{f}:{s}:{a}']for a in arms]for s in seeds]for f in authors],float)
m=metrics(counts.sum(0));fold=metrics(counts);c=np.array([[[r[s][a]for a in arms]for s in seeds]for r in x['rootCounts'].values()],float);assert np.allclose(c.sum(0),counts.sum(0))
rng=np.random.default_rng(47301);boot=[]
for _ in range(10000):
 z=metrics(c[rng.integers(len(c),size=len(c))].sum(0));boot.append(float((z['word'][:,1]-z['word'][:,0]).mean()))
delta=m['word'][:,1]-m['word'][:,0];ci=np.quantile(boot,[.025,.975])
qual=(delta>=.5).all() and ci[0]>0 and (fold['word'][:,:,1]>=fold['word'][:,:,0]).all() and (fold['short'][:,:,1]>=fold['short'][:,:,0]).all() and all((fold[k][:,:,1]<=fold[k][:,:,0]).all()for k in ['extra','miss'])
out={'scope':'new synthetic held only; no independent natural certificate or model selection','pooledBySeed':{k:v.tolist()for k,v in m.items()},'byAuthorSeed':{k:v.tolist()for k,v in fold.items()},'arms':arms,'seeds':seeds,'authors':authors,'roots':len(c),'checks':x['checks'],'meanWordDelta':float(delta.mean()),'seedDelta':delta.tolist(),'ci95':ci.tolist(),'metricGate':bool(qual)}
json.dump(out,open('result-aggregate.json','x'),indent=2);print({k:out[k]for k in ['meanWordDelta','seedDelta','ci95','metricGate']})
