import json,numpy as np
d=json.load(open('certificate-counts-private.json'));g=np.array(d['groups'],dtype=np.int64)
def metrics(a):
 return np.stack([200*a[...,0]/(a[...,1]+a[...,2]),100*a[...,3]/a[...,4],100*a[...,5]/a[...,6],a[...,7],a[...,8]],axis=-1)
def good(q):return bool(q[0]>=0 and q[1]>=0 and q[2]>=0 and q[4]<=0)
total=g.sum(axis=0);pools=[]
for p in d['pools']:
 c=np.array(p['counts']);m=metrics(c);ji=m[1]-m[0];ai=m[2]-m[0];aj=m[2]-m[1]
 pools.append(dict(outer=p['outer'],source=p['source'],strictRows=p['strictRows'],independent=m[0].tolist(),joint=m[1].tolist(),anchored=m[2].tolist(),jointVsIndependent=ji.tolist(),anchorVsIndependent=ai.tolist(),anchorVsJoint=aj.tolist(),jointPass=good(ji),anchorPass=good(ai)))
assert np.array_equal(total,np.array([p['counts'] for p in d['pools']]).sum(axis=0))
rng=np.random.default_rng(41501);n=len(g);samples=[]
for k in range(0,10000,100):
 w=rng.multinomial(n,np.ones(n)/n,size=100);m=metrics(np.einsum('bi,ijk->bjk',w,g));samples.append(np.stack([m[:,1]-m[:,0],m[:,2]-m[:,0],m[:,2]-m[:,1]],axis=1))
ci=np.percentile(np.concatenate(samples),[2.5,97.5],axis=0);m=metrics(total);q=np.stack([m[1]-m[0],m[2]-m[0],m[2]-m[1]])
jc=sum(p['jointPass'] for p in pools);ac=sum(p['anchorPass'] for p in pools)
gates=dict(word=bool(q[1,0]>=.05 and ci[0,1,0]>0),oov=bool(q[1,1]>=.25 and ci[0,1,1]>=0),allPools=ac==6,wordRetention=bool(q[2,0]>=0 and ci[0,2,0]>=-.1),oovRetention=bool(q[2,1]>=0 and ci[0,2,1]>=-.1),safetyBenefit=bool(ac>jc or (jc==6 and ci[0,2,0]>0 and q[2,1]>=0 and q[2,2]>=0 and q[2,4]<=0)),pointwiseParity=all(d[k] for k in ['zeroLockViolations','zeroShortLoss','zeroFixedChanges','exactAbstain']))
out=dict(scope='Fresh unseen-root source-only teacher certificate. Not outer or official.',metrics=['Word F1 %','Long raw OOV recall %','Short 1-3 recall %','Extra cuts','Missed cuts'],arms=['independent','joint','anchored'],pooled=m.tolist(),comparisons=['joint−independent','anchor−independent','anchor−joint'],delta=q.tolist(),ci95=ci.transpose(1,2,0).tolist(),pools=pools,gates=gates,passGate=all(gates.values()),rootCount=n,shortSpans=d['shortSpans'],tokenChecks=d['tokenChecks'],abstentions=d['abstentions'],jointPools=jc,anchorPools=ac,bootstrap=10000,seed=41501)
json.dump(out,open('certificate-aggregate.json','w'),indent=2);print(json.dumps(out,indent=2))
