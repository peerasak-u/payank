import numpy as np,json,pathlib
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64);assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,:,4]==3933) and np.all(tot[:,:,2]==80696)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(34201);delta=[]
for i in range(10000):
 q=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(q);delta.append(np.stack([a[:,2:]-a[:,:2],b[:,2:]-b[:,:2]],axis=1))
ci=np.quantile(delta,[.025,.975],axis=0)*100
modes=['exact','rounded'];arms=['base','repeat','new'];pk=json.load(open('pack-aggregate.json'))
ranges={mode:{arm:[min(v['bytes']for v in pk.values()if v['mode']==mode and v['arm']==arm),max(v['bytes']for v in pk.values()if v['mode']==mode and v['arm']==arm)]for arm in arms}for mode in modes}
cap={mode:all(v['bytes']<=100000 for v in pk.values()if v['mode']==mode)for mode in modes}
gate={mode:bool(((r[i,2]-r[i,:2])>0).all() and (ci[0,i,0,:]>0).all() and ((o[i,2]-o[i,:2])>=0).all() and (cap[mode] if mode=='rounded' else True))for i,mode in enumerate(modes)}
result={'rows':d['rows'],'clusters':len(x),'modes':modes,'arms':arms,'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'newWordDeltaPP_vs_base_repeat':((r[:,2:]-r[:,:2])*100).tolist(),'newOOVDeltaPP_vs_base_repeat':((o[:,2:]-o[:,:2])*100).tolist(),'meanPairedClusterBootstrap95PP':{'axes':['lower_upper','exact_rounded','word_oov','base_repeat'],'values':ci.tolist()},'packageSizeRanges':ranges,'allFoldCap':cap,'gates':gate,'exactModeResearchOnly':True}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
