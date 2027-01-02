import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
tot=x.sum(axis=0)
assert d['rows']==8445 and len(x)==7513
base=json.load(open('../T274-width-oof/strict-span-aggregate.json'))['arms'];oov=json.load(open('../T274-width-oof/oov-aggregate.json'))['arms']
for j,s in enumerate([6101,7103]):
 m=next(r for r in base if r['width']==20 and r['seed']==s);q=next(r for r in oov if r['width']==20 and r['seed']==s)['groups']['rawOOV']
 assert np.array_equal(tot[j,0],np.asarray([m['tp'],m['pred'],m['gold'],q['tpLong'],q['goldLong']]))
r,o=rates(tot)
rng=np.random.default_rng(32101);delta=[]
for i in range(10000):
 s=x[rng.integers(0,len(x),len(x))].sum(axis=0);a,b=rates(s);delta.append([(a[:,2]-a[:,1]).mean(),(b[:,2]-b[:,1]).mean(),(a[:,2]-a[:,0]).mean(),(b[:,2]-b[:,0]).mean()])
ci=(np.quantile(delta,[.025,.975],axis=0)*100).tolist()
res={'rows':d['rows'],'clusters':len(x),'seeds':[6101,7103],'arms':['baseline','repeat','new'],'counts':x.sum(axis=0).tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'newMinusRepeatWordPP':((r[:,2]-r[:,1])*100).tolist(),'newMinusRepeatOOVPP':((o[:,2]-o[:,1])*100).tolist(),'newMinusBaseWordPP':((r[:,2]-r[:,0])*100).tolist(),'newMinusBaseOOVPP':((o[:,2]-o[:,0])*100).tolist(),'meanPairedBootstrap95PP':ci,'ciColumns':['word new-repeat','oov new-repeat','word new-base','oov new-base']}
res["gate"]=bool(((r[:,2]-r[:,1])>0).all() and ((r[:,2]-r[:,0])>0).all() and ci[0][0]>0 and ci[0][2]>0 and ((o[:,2]-o[:,1])>=-.001).all() and ((o[:,2]-o[:,0])>=-.001).all())
speed=json.load(open('speed-aggregate.json'));modelCap=speed['incrementalModuleBrotliBytes']+speed['coefficientBytes']<=5000;speedCap=all(s['pairedMedianRatio']<=2 for s in speed['speed']);res['T274BaselineExact']=True;res['modelCap']=modelCap;res['speedCap']=speedCap;res['gate']=res['gate'] and modelCap and speedCap;res['selection']=json.load(open('selection-aggregate.json'))
open('result-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
