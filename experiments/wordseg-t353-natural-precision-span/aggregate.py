import numpy as np,json
d=json.load(open('group-counts-private.json'));x=np.array(list(d['groups'].values()),dtype=np.int64)[:,0]
assert d['rows']==8445 and len(x)==7513
tot=x.sum(axis=0);assert np.all(tot[:,4]==3933) and np.all(tot[:,2]==80696)
nat=json.load(open('../T342-seed-soup/result-aggregate.json'));old=json.load(open('../T349-natural-span-combine/result-aggregate.json'));pair=json.load(open('../T351-precision-span-pairs/result-aggregate.json'))
assert np.array_equal(tot[:3],np.array([nat['counts'][1][2],old['counts'][3],pair['counts'][2]]))
def rates(y):return 2*y[...,0]/(y[...,1]+y[...,2]),y[...,3]/y[...,4]
r,o=rates(tot);rng=np.random.default_rng(35301);delta=[]
for i in range(10000):
 a,b=rates(x[rng.integers(0,len(x),len(x))].sum(axis=0));delta.append([a[3]-a[:3],b[3]-b[:3]])
ci=np.quantile(delta,[.025,.975],axis=0)*100
pk=json.load(open('pack-aggregate.json'));prev={k:json.load(open(f'../{d}/pack-aggregate.json'))for k,d in [('natural','T342-seed-soup'),('oldcombo','T349-natural-span-combine'),('paired','T351-precision-span-pairs')]}
for k,v in pk.items():
 arm=v['arm']
 if arm!='combined':assert v['bytes']==prev[arm][k.replace(arm,{'natural':'new','oldcombo':'combined','paired':'paired'}[arm])]['bytes']
cap=all(v['bytes']<100000 for v in pk.values())
result={'rows':d['rows'],'clusters':len(x),'arms':['T342-natural-rounded','T349-combined-rounded','T351-paired-rounded','T353-combined-rounded'],'counts':tot.tolist(),'wordF1':r.tolist(),'longRawOOVRecall':o.tolist(),'wordDeltaPP':((r[3]-r[:3])*100).tolist(),'oovDeltaPP':((o[3]-o[:3])*100).tolist(),'pairedClusterBootstrap95PP':{'axes':['low_high','word_oov','natural_oldcombo_paired'],'values':ci.tolist()},'packageSizeRanges':{arm:[min(v['bytes']for v in pk.values()if v['arm']==arm),max(v['bytes']for v in pk.values()if v['arm']==arm)]for arm in ('natural','oldcombo','paired','combined')},'allFoldCap':cap,'priorExact':True,'gate':bool(r[3]>r[0] and ci[0,0,0]>0 and o[3]>=o[0] and cap)}
open('result-aggregate.json','w').write(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
