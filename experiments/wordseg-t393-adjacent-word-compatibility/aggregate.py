import json,numpy as np,pathlib
P=pathlib.Path('.')
x=json.load(open('group-counts-private.json'));g=np.asarray(list(x['groups'].values()),dtype=np.int64);assert g.shape==(7513,3,3,9) and x['rows']==8445
pol=['6101','7103','rounded'];arms=['base','pair','arc']
tot=g.sum(axis=0)
# Match original T341 seed controls and T342 rounded actual counts exactly.
a=json.load(open('../T341-combined-natural-nested/result-aggregate.json'))['counts'];b=json.load(open('../T342-seed-soup/result-aggregate.json'))['counts']
expected=np.asarray([a[0][2],a[1][2],b[1][2]])
assert np.array_equal(tot[:,0,:5],expected)
def metric(v):
 word=200*v[...,0]/(v[...,1]+v[...,2]);oov=100*v[...,3]/v[...,4];short=100*v[...,5]/v[...,6]
 return np.stack([word,oov,short],axis=-1)
m=metric(tot)
rng=np.random.default_rng(39101);N=len(g);flat=g.reshape(N,-1).astype(np.float64);bs=[]
for k in range(0,10000,100):
 w=rng.multinomial(N,np.ones(N)/N,size=100).astype(np.float64);u=(w@flat).reshape(100,3,3,9);bs.append(metric(u))
boot=np.concatenate(bs,axis=0)
def contrast(p,a,b):
 delta=m[p,a]-m[p,b];ci=np.percentile(boot[:,p,a]-boot[:,p,b],[2.5,97.5],axis=0).T
 return {k:{'deltaPP':float(delta[i]),'CI95PP':ci[i].tolist()}for i,k in enumerate(['Word','OOV','short'])}
scores={}
for pi,p in enumerate(pol):
 scores[p]={}
 for ai,arm in enumerate(arms):
  scores[p][arm]={'WordF1':float(m[pi,ai,0]),'OOVRecall':float(m[pi,ai,1]),'shortRecall':float(m[pi,ai,2]),'counts':tot[pi,ai].tolist()}
 scores[p]['pair-vs-base']=contrast(pi,1,0);scores[p]['arc-vs-base']=contrast(pi,2,0);scores[p]['pair-vs-arc']=contrast(pi,1,2)
f=np.asarray(json.load(open('score-aggregate.json'))['foldTotals']);assert np.array_equal(f.sum(axis=2),tot)
fm=metric(f);fd=fm[:,1]-fm[:,0]
pkg=json.load(open('package-aggregate.json'))['packages'];spd=json.load(open('speed-aggregate.json'))['speed']
r=scores['rounded'];pair=r['pair-vs-base'];pairArc=r['pair-vs-arc']
gate={'seedPositive':all(scores[p]['pair-vs-base']['Word']['deltaPP']>0 and scores[p]['pair-vs-base']['OOV']['deltaPP']>0 for p in pol[:2]),
'roundedPointGains':pair['Word']['deltaPP']>=.10 and pair['OOV']['deltaPP']>=.50,
'roundedPositiveCIs':pair['Word']['CI95PP'][0]>0 and pair['OOV']['CI95PP'][0]>0,
'roundedVsArc':pairArc['Word']['CI95PP'][0]>0 and pairArc['OOV']['deltaPP']>=0,
'shortGuard':all(scores[p]['pair-vs-base']['short']['deltaPP']>-.2 for p in pol),
'notOneFold':np.sum(fd[2,:,0]>0)>=2 and np.sum(fd[2,:,1]>0)>=2,
'size':all(v['bytes']<=100000 and v['addedBytes']<=5000 for tag,v in pkg.items()if tag.endswith('-pair')),
'speed':all(v['pairedMedianRatio']<=1.25 for v in spd if v['arm']=='pair')}
gate={k:bool(v)for k,v in gate.items()}
out={'scope':'Fixed original grouped own-source OOF diagnostic only, no official/retired/independent held. 10,000 paired root bootstrap seed39101 exact count aggregates. Current T341/T342 control counts reproduced. No promotion unless all prereg gates pass.','rows':8445,'roots':7513,'controlCountsExact':True,'scores':scores,'foldPairMinusBasePP':fd.tolist(),'gate':gate,'pass':all(gate.values()),'speed':spd,'packages':{k:{'bytes':v['bytes'],'addedBytes':v['addedBytes']}for k,v in pkg.items()}}
(P/'result-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'scores':scores,'gate':gate,'pass':out['pass'],'speed':spd},indent=2))
