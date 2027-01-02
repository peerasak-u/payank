import json,numpy as np
x=json.load(open('counts-private.json'));arms=['D','R','A'];seeds=['6101','7103'];authors=[0,1,2];K=x['k']
def metrics(c):
 c=np.asarray(c,dtype=float);a=lambda k:c[...,K[k]];d=lambda n,v:np.divide(n,v,out=np.zeros_like(n,dtype=float),where=v!=0)
 return {'word':100*d(2*a('wtp'),a('wpred')+a('wgold')),'boundary':100*d(2*a('btp'),a('bpred')+a('bgold')),'oov':100*d(a('ovtp'),a('ovgold')),'short':100*d(a('stp'),a('sgold')),'extra':a('extra'),'miss':a('miss'),'trustedGapF1':100*d(2*a('knownTP'),a('knownPred')+a('knownGold')),'trustedGapAccuracy':100*d(a('knownCorrect'),a('knownN'))}
counts=np.array([[[x['results'][f'{f}:{s}:{a}']for a in arms]for s in seeds]for f in authors],float)
m=metrics(counts.sum(0));fold=metrics(counts);c=np.array([[[r[s][a]for a in arms]for s in seeds]for r in x['rootCounts'].values()],float);assert np.allclose(c.sum(0),counts.sum(0))
rng=np.random.default_rng(46401);boot={a:[]for a in ['D','R']}
for _ in range(10000):
 z=metrics(c[rng.integers(len(c),size=len(c))].sum(0))
 for a in boot:boot[a].append(float((z['word'][:,2]-z['word'][:,arms.index(a)]).mean()))
comp={}
for a in boot:
 i=arms.index(a);delta=m['word'][:,2]-m['word'][:,i];ci=np.quantile(boot[a],[.025,.975])
 pass_=delta.mean()>=.5 and ci[0]>0 and (delta>=0).all() and (fold['word'][:,:,2]>=fold['word'][:,:,i]).all() and (m['short'][:,2]>=m['short'][:,i]).all() and (fold['short'][:,:,2]>=fold['short'][:,:,i]).all() and (fold['oov'][:,:,2]>=fold['oov'][:,:,i]).all() and all((fold[k][:,:,2]<=fold[k][:,:,i]).all() for k in ['extra','miss'])
 comp['A-'+a]={'wordDelta':float(delta.mean()),'seedDelta':delta.tolist(),'ci95':ci.tolist(),'pass':bool(pass_)}
out={'scope':'reverse transfer to original grouped source-fold OOF, not official or external','pooledBySeed':{k:v.tolist()for k,v in m.items()},'byAuthorSeed':{k:v.tolist()for k,v in fold.items()},'arms':arms,'seeds':seeds,'authors':authors,'roots':len(c),'checks':x['checks'],'comparisons':comp,'metricGate':all(z['pass']for z in comp.values())}
json.dump(out,open('result-aggregate.json','x'),indent=2);print(out['comparisons'])
