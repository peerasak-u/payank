import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(x.sum(axis=0));rng=np.random.default_rng(34401);delta=[]
pairs=[(2,1),(2,0),(2,3)]
for i in range(10000):
 s=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(s);delta.append([(q[:,j]-q[:,k]).mean() for j,k in pairs for q in [a,b]])
ci=(np.quantile(delta,[.025,.975],axis=0)*100).tolist()
res={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['T278base','ordinalRepeat','ordinalNew','T341new'],'counts':x.sum(axis=0).tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'comparisons':{f'newMinus{v}':{'wordPP':((r[:,2]-r[:,k])*100).tolist(),'oovPP':((o[:,2]-o[:,k])*100).tolist()} for k,v in [(1,'Repeat'),(0,'Base'),(3,'T341new')]},'meanPairedBootstrap95PP':ci,'ciColumns':['word new-repeat','oov new-repeat','word new-base','oov new-base','word new-T341','oov new-T341']}
pack=json.load(open('pack-aggregate.json'));res['packageMinMaxBytes']=[min(v['bytes'] for v in pack.values()),max(v['bytes'] for v in pack.values())]
res['gate']=bool(((r[:,2]-r[:,1])>0).all() and ((r[:,2]-r[:,0])>0).all() and ci[0][0]>0 and ci[0][2]>0 and ((o[:,2]-o[:,1])>=-.001).all() and ((o[:,2]-o[:,0])>=-.001).all() and res['packageMinMaxBytes'][1]<100000)
open('result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
