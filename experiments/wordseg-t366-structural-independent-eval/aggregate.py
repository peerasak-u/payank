import json,numpy as np
d=json.load(open('counts-private.json'));rows=d['rows'];sources=sorted(set(r['category'] for r in rows));x={s:np.array([r['c'] for r in rows if r['category']==s],dtype=np.int64) for s in sources}
assert sources==['grammar','name']
def f1(a):return 200*a[...,0]/(a[...,1]+a[...,2])
def macro(xx):return np.mean([f1(a.sum(0)) for a in xx.values()],axis=0)
def delta(r):return r[1]-r[0]
r=macro(x);rng=np.random.default_rng(36601);B=[]
for _ in range(10000):
 z={s:a[rng.integers(0,len(a),len(a))] for s,a in x.items()};B.append(delta(macro(z)))
ci=np.quantile(B,[.025,.975],axis=0);sd={s:f1(a.sum(0)) for s,a in x.items()}
controls=np.array([r['c'] for r in rows if r['subtype']=='lexicalized'],dtype=np.int64);assert len(controls)>0
ctrl=f1(controls.sum(0));cd=delta(ctrl);gate=bool((delta(r)>0).all() and (ci[0]>0).all() and all((delta(a)>0).all() for a in sd.values()) and (cd>=-1).all())
res={'scope':'prospective authored structural eval-only, two independent SHORT refs, restored frozen full models','categoryRows':{s:len(a) for s,a in x.items()},'arms':d['arms'],'macroWordF1':r.tolist(),'newMinusBasePP':delta(r).tolist(),'paired95CI':ci.tolist(),'categoryWordF1':{s:a.tolist() for s,a in sd.items()},'controlRows':len(controls),'controlWordF1':ctrl.tolist(),'controlDeltaPP':cd.tolist(),'gate':gate}
strict={s:np.array([r['c'] for r in rows if r['category']==s and r['strict']],dtype=np.int64) for s in sources}
res['strictCounts']={k:len(a) for k,a in strict.items()}
if all(len(a)>=10 for a in strict.values()):res['strictMacroWordF1']=macro(strict).tolist()
open('result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(res)
