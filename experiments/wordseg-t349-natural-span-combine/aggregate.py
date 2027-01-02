import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)[:,0]
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,4]==3933) and np.all(tot[:,2]==80696)
prior=json.load(open('../T342-seed-soup/result-aggregate.json'));span=json.load(open('../T348-span-seed-soup/result-aggregate.json'))
assert np.array_equal(tot[:3],np.array([prior['counts'][1][0],prior['counts'][1][2],span['counts'][1]]))
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(34901);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([a[3]-a[:3],b[3]-b[:3]])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'))
prev=json.load(open('../T342-seed-soup/pack-aggregate.json'));prevSpan=json.load(open('../T348-span-seed-soup/pack-aggregate.json'))
for k,v in pk.items():
 arm=v['arm']
 if arm!='combined':assert v['bytes']==(prevSpan if arm=='word' else prev)[k.replace('natural','new')]['bytes']
cap=all(v['bytes']<100000 for v in pk.values())
result={'rows':d['rows'],'clusters':len(x),'arms':['T278-rounded','T341-natural-rounded','T346-span-rounded','T349-combined-rounded'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[3]-r[:3])*100).tolist(),'oovDeltaPP':((o[3]-o[:3])*100).tolist(),'pairedClusterBootstrap95PP':{'axes':['low_high','word_oov','base_natural_span'],'values':ci.tolist()},'packageSizeRanges':{arm:[min(v['bytes']for v in pk.values()if v['arm']==arm),max(v['bytes']for v in pk.values()if v['arm']==arm)]for arm in ('base','natural','word','combined')},'allFoldCap':cap,'priorExact':True,'gate':bool(r[3]>r[1] and ci[0,0,1]>0 and o[3]>=o[1] and cap)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
