import json,numpy as np
d=json.load(open('fold-counts-private.json'));rows=d['rows'];sources=sorted(set(r['source'] for r in rows));x={s:np.array([r['c'] for r in rows if r['source']==s],dtype=np.int64) for s in sources}
def f1(a):return (200*a[...,0]/(a[...,1]+a[...,2])).mean(axis=1)
def macro(xx):return np.mean([f1(a.sum(0)) for a in xx.values()],axis=0)
def delta(r):return r[2,:]-r[:2,:]
r=macro(x);rng=np.random.default_rng(34302);B=[]
for _ in range(10000):
 z={s:a[rng.integers(0,len(a),len(a))] for s,a in x.items()};B.append(delta(macro(z)))
ci=np.quantile(B,[.025,.975],axis=0);sd={s:f1(a.sum(0)) for s,a in x.items()}
res={'scope':'secondary descriptive matched rounded fold comparison; no selection, tuning or official inference','sourceRows':{s:len(a) for s,a in x.items()},'arms':d['arms'],'macroMeanFoldWordF1':r.tolist(),'newMinusBaseAndRepeatPP':delta(r).tolist(),'delta95CI':ci.tolist(),'sourceWordF1':{s:v.tolist() for s,v in sd.items()}}
open('fold-result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(res)
