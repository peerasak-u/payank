import numpy as np,json,pathlib
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64);assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,:,4]==3933) and np.all(tot[:,:,2]==80696)
base=json.load(open('../T274-width-oof/strict-span-aggregate.json'))['arms'];oov=json.load(open('../T274-width-oof/oov-aggregate.json'))['arms']
for j,s in enumerate([6101,7103]):
 m=next(r for r in base if r['width']==20 and r['seed']==s);o=next(r for r in oov if r['width']==20 and r['seed']==s)['groups']['rawOOV']
 assert np.array_equal(tot[j,0],np.asarray([m['tp'],m['pred'],m['gold'],o['tpLong'],o['goldLong']]))
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(32801);delta=[]
for i in range(10000):
 q=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(q);delta.append(np.stack([(a[:,1:]-a[:,0:1]).mean(axis=0),(b[:,1:]-b[:,0:1]).mean(axis=0)]))
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));cap={w:all(a['bytes']<=100000 for a in pk.values() if a['arm']==w) for w in ['add','replace']}
gates={w:bool(((r[:,j]-r[:,0])>=.001).all() and ci[0,0,j-1]>0 and ((o[:,j]-o[:,0])>=-.001).all() and cap[w])for j,w in [(1,'add'),(2,'replace')]}
result={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['base','add','replace'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[:,1:]-r[:,0:1])*100).tolist(),'oovDeltaPP':((o[:,1:]-o[:,0:1])*100).tolist(),'meanPairedClusterBootstrap95PP':{'axes':['lower_upper','word_oov','add_replace'],'values':ci.tolist()},'cap':cap,'gates':gates,'T274BaselineExact':True,'unityExact':True,'packageSizeRanges':{w:[min(a['bytes'] for a in pk.values() if a['arm']==w),max(a['bytes'] for a in pk.values() if a['arm']==w)]for w in ['add','replace']}}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
