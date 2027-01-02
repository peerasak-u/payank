import json,numpy as np
d=json.load(open('counts-private.json'));rows=d['rows'];sources=sorted(set(r['source'] for r in rows))
x={s:np.array([r['c'] for r in rows if r['source']==s],dtype=np.int64) for s in sources}
# dims doc,variant,seed,fold,arm,reference,count; F1 equal corpus weights, then matched folds/seeds averaged.
def f1(a):return 200*a[...,0]/(a[...,1]+a[...,2])
def macro(xx):return np.mean([f1(a.sum(0)) for a in xx.values()],axis=0)
def delta(r):return np.stack([(r[:,:,:,2,:]-r[:,:,:,1,:]).mean((1,2)),(r[:,:,:,2,:]-r[:,:,:,0,:]).mean((1,2))],axis=1)
r=macro(x);rng=np.random.default_rng(33501);B=[]
for _ in range(5000):
 z={s:a[rng.integers(0,len(a),len(a))] for s,a in x.items()};B.append(delta(macro(z)))
result={'scope':'Independent natural held corpus, two blind AI references separately; grouped frozen fold models; no tuning/training/official results','sourceRows':{s:len(a) for s,a in x.items()},'variants':d['variants'],'arms':d['arms'],'seeds':d['seeds'],'macroWordF1ByVariantSeedFoldArmReference':r.tolist(),'macroMeanSeedFoldWordF1':r.mean((1,2)).tolist(),'meanDeltaNewMinusRepeatAndBaseReference':delta(r).tolist(),'meanDelta95CI':np.quantile(B,[.025,.975],axis=0).tolist(),'sourceMeanSeedFoldWordF1':{s:f1(a.sum(0)).mean((1,2)).tolist() for s,a in x.items()}}
strict={s:np.array([q['c'] for q in rows if q['source']==s and q['strict']],dtype=np.int64) for s in sources}
result['strictCounts']={s:len(a) for s,a in strict.items()}
if all(len(a)>=10 for a in strict.values()):result['strictMacroMeanSeedFoldWordF1']=macro(strict).mean((1,2)).tolist()
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print('macro',result['macroMeanSeedFoldWordF1'],'new delta',result['meanDeltaNewMinusRepeatAndBaseReference'],'CI',result['meanDelta95CI'])
