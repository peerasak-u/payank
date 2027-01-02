import json,numpy as np
D=json.load(open('diagnostic-counts-private.json'));g=np.array(D['groups'],dtype=np.int64)
def metrics(a):return np.stack([200*a[...,0]/(a[...,1]+a[...,2]),100*a[...,3]/a[...,4],100*a[...,5]/a[...,6],a[...,7],a[...,8]],axis=-1)
comparisons=[(2,0),(2,1),(1,0)];names=['S−D','S−U','U−D'];total=g.sum(axis=0);pools=[]
def safe(q):return bool(q[0]>=0 and q[1]>=0 and q[2]>=0 and q[3]<=0 and q[4]<=0)
for j,c in enumerate(D['pools']):
 m=metrics(np.array(c));delta=np.stack([m[a]-m[b] for a,b in comparisons]);pools.append({'originalFold':j,'strictRows':D['strictFold'][j],'scores':m.tolist(),'delta':delta.tolist(),'SvsDpass':safe(delta[0]),'SvsUpass':safe(delta[1])})
assert np.array_equal(total,np.array(D['pools']).sum(axis=0));rng=np.random.default_rng(44001);n=len(g);samples=[]
for k in range(0,10000,100):
 w=rng.multinomial(n,np.ones(n)/n,size=100);m=metrics(np.einsum('bi,ijk->bjk',w,g));samples.append(np.stack([m[:,a]-m[:,b] for a,b in comparisons],axis=1))
ci=np.percentile(np.concatenate(samples),[2.5,97.5],axis=0);m=metrics(total);q=np.stack([m[a]-m[b] for a,b in comparisons]);gates={'wordVsD':bool(q[0,0]>=.05 and ci[0,0,0]>0),'wordVsU':bool(q[1,0]>=.05 and ci[0,1,0]>0),'oovVsD':bool(q[0,1]>=.25 and ci[0,0,1]>=0),'oovVsU':bool(q[1,1]>=.25 and ci[0,1,1]>=0),'allFoldVsD':all(p['SvsDpass'] for p in pools),'allFoldVsU':all(p['SvsUpass'] for p in pools)}
out={'scope':'One fixed prior-source non-independent mechanism diagnostic, not independent/official','metrics':['Word F1 %','Long raw OOV recall %','Short 1-3 recall %','Extra cuts','Missed cuts'],'arms':['D','U','S'],'pooled':m.tolist(),'comparisons':names,'delta':q.tolist(),'ci95':ci.transpose(1,2,0).tolist(),'pools':pools,'gates':gates,'passGate':all(gates.values()),'rootCount':n,'strictRows':D['strict'],'parity':D['parity'],'bootstrap':10000,'seed':44001}
json.dump(out,open('diagnostic-aggregate.json','x'),indent=2);print(json.dumps(out,indent=2))
