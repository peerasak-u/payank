import json,numpy as np
d=json.load(open('counts-private.json'));rows=d['rows'];sources=sorted(set(r['source'] for r in rows))
x={s:np.array([r['c'] for r in rows if r['source']==s],dtype=np.int64) for s in sources}
def f1(a):return 200*a[...,0]/(a[...,1]+a[...,2])
def macro(xx):return np.mean([f1(a.sum(0)) for a in xx.values()],axis=0)
def delta(r):return r[2,:]-r[:2,:]
r=macro(x);rng=np.random.default_rng(34301);B=[]
for _ in range(10000):
 z={s:a[rng.integers(0,len(a),len(a))] for s,a in x.items()};B.append(delta(macro(z)))
ci=np.quantile(B,[.025,.975],axis=0)
sd={s:f1(a.sum(0)) for s,a in x.items()}
source_vs_live=np.array([v[2]-v[0] for v in sd.values()])
gate=bool((delta(r)>0).all() and (ci[0,0,:]>0).all() and ((source_vs_live>0).all(axis=1).sum()>=2) and (source_vs_live>=-1).all())
result={'scope':'independent source eval-only, full frozen models, two blind AI refs separately','sourceRows':{s:len(a) for s,a in x.items()},'arms':d['arms'],'macroWordF1':r.tolist(),'T345MinusT131AndT340PP':delta(r).tolist(),'T345Delta95CI':ci.tolist(),'sourceWordF1':{s:v.tolist() for s,v in sd.items()},'gate':gate}
strict={s:np.array([q['c'] for q in rows if q['source']==s and q['strict']],dtype=np.int64) for s in sources}
result['strictCounts']={s:len(a) for s,a in strict.items()}
if all(len(a)>=10 for a in strict.values()):result['strictMacroWordF1']=macro(strict).tolist()
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(result)
