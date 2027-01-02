import json,numpy as np
d=json.load(open('certificate-counts-private.json'));g=np.array(d['groups'],dtype=np.int64)
def metrics(a):
 return np.stack([200*a[...,0]/(a[...,1]+a[...,2]),100*a[...,3]/a[...,4],100*a[...,5]/a[...,6],a[...,7],a[...,8]],axis=-1)
def delta(a):return metrics(a)[...,1,:]-metrics(a)[...,0,:]
total=g.sum(axis=0);pools=[]
for p in d['pools']:
 c=np.array(p['counts']);m=metrics(c);q=m[1]-m[0];good=q[0]>=0 and q[1]>=0 and q[2]>=0 and q[4]<=0
 pools.append(dict(outer=p['outer'],source=p['source'],strictRows=p['strictRows'],independent=m[0].tolist(),joint=m[1].tolist(),delta=q.tolist(),passGate=bool(good)))
assert np.array_equal(total,np.array([p['counts'] for p in d['pools']]).sum(axis=0))
rng=np.random.default_rng(41301);n=len(g);samples=[]
for k in range(0,10000,100):
 w=rng.multinomial(n,np.ones(n)/n,size=100);a=np.einsum('bi,ijk->bjk',w,g);samples.append(delta(a))
ci=np.percentile(np.concatenate(samples),[2.5,97.5],axis=0);q=delta(total)
gates=dict(word=bool(q[0]>=.05 and ci[0,0]>0),oov=bool(q[1]>=.25 and ci[0,1]>=0),allPools=all(p['passGate'] for p in pools))
out=dict(scope='Unseen root source-only teacher certificate (not outer or official); repeated root contributions paired in bootstrap',metrics=['Word F1 %','Long raw OOV recall %','Short 1-3 recall %','Extra cuts','Missed cuts'],independent=metrics(total)[0].tolist(),joint=metrics(total)[1].tolist(),delta=q.tolist(),ci95=ci.T.tolist(),pools=pools,gates=gates,passGate=all(gates.values()),rootCount=n,decoderChecks=d['decoderChecks'],tokenChecks=d['tokenChecks'],bootstrap=10000,seed=41301)
json.dump(out,open('certificate-aggregate.json','w'),indent=2);print(json.dumps(out,indent=2))
