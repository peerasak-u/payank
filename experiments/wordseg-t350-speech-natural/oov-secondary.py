import json,numpy as np
x=np.array(list(json.load(open('oov-secondary-counts-private.json')).values()),dtype=np.int64);tot=x.sum(0)
assert (tot[:,:,1].sum(1)==3933).all() and (tot[:,:,1]==tot[0,:,1]).all()
def recall(t):return 100*t[...,0]/t[...,1]
r=recall(tot);rng=np.random.default_rng(35002);b=[]
for i in range(10000):
 a=recall(x[rng.integers(0,len(x),len(x))].sum(0));b.append(a[2]-a[:2])
res={'scope':'Secondary descriptive OOV distinction, not primary gate','arms':['natural','repeat','new'],'partitions':['absent_all_added_raw','present_any_added_raw'],'counts':tot.tolist(),'recall':r.tolist(),'newMinusNaturalAndRepeatPP':(r[2]-r[:2]).tolist(),'pairedRootBootstrap95PP':np.nanquantile(b,[.025,.975],axis=0).tolist()}
open('oov-secondary-aggregate.json','w').write(json.dumps(res,indent=2)+'\n');print(res)
