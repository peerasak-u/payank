import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64);assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);base=json.load(open('../T274-width-oof/strict-span-aggregate.json'))['arms'];oov=json.load(open('../T274-width-oof/oov-aggregate.json'))['arms']
for j,s in enumerate([6101,7103]):
 m=next(r for r in base if r['width']==18 and r['seed']==s);o=next(r for r in oov if r['width']==18 and r['seed']==s)['groups']['rawOOV']
 assert np.array_equal(tot[j,0],np.asarray([m['tp'],m['pred'],m['gold'],o['tpLong'],o['goldLong']]))
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(32701);delta=[]
for i in range(10000):
 y=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(y);delta.append([(a[:,1]-a[:,0]).mean(),(b[:,1]-b[:,0]).mean(),(a[:,2]-a[:,0]).mean(),(b[:,2]-b[:,0]).mean(),(a[:,2]-a[:,1]).mean(),(b[:,2]-b[:,1]).mean()])
ci=np.quantile(delta,[.025,.975],axis=0)*100
cost=json.load(open('cost-aggregate.json'));speedCap=all(a['pairedContextRatio']<=2 for a in cost['speed']);sizeCap=cost['estimatedComponentRange'][1]<=100000;audit=cost['audit'];parity=audit['finiteMismatches']==0 and audit['tokenMismatch']==0 and audit['maxAbsLogitError']<0.0002
gate=bool(((r[:,2]-r[:,0])>=.001).all() and ((r[:,2]-r[:,1])>0).all() and ci[0,2]>0 and ci[0,4]>0 and ((o[:,2]-o[:,0])>=-.001).all() and ((o[:,2]-o[:,1])>=-.001).all() and speedCap and sizeCap and parity)
result={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['b18','shape','context'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'shapeMinusBaseWordPP':((r[:,1]-r[:,0])*100).tolist(),'shapeMinusBaseOOVPP':((o[:,1]-o[:,0])*100).tolist(),'contextMinusBaseWordPP':((r[:,2]-r[:,0])*100).tolist(),'contextMinusBaseOOVPP':((o[:,2]-o[:,0])*100).tolist(),'contextMinusShapeWordPP':((r[:,2]-r[:,1])*100).tolist(),'contextMinusShapeOOVPP':((o[:,2]-o[:,1])*100).tolist(),'meanPairedGroupBootstrap95PP':ci.tolist(),'ciColumns':['shape-base Word','shape-base OOV','context-base Word','context-base OOV','context-shape Word','context-shape OOV'],'exactT274Baseline':True,'speedCap':speedCap,'sizeCap':sizeCap,'sampleRuntimeParity':parity,'gate':gate}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
