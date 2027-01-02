import json,numpy as np
d=json.load(open('certificate-counts-private.json'));g=np.array(d['groups'],dtype=np.int64)
def metrics(a):return np.stack([200*a[...,0]/(a[...,1]+a[...,2]),100*a[...,3]/a[...,4],100*a[...,5]/a[...,6],a[...,7],a[...,8]],axis=-1)
pairs=[(3,2),(3,0),(3,1),(1,0),(2,0)]
labels=['robustJoint_vs_robustIndependent','robustJoint_vs_ordinaryIndependent','robustJoint_vs_ordinaryJoint','ordinaryJoint_vs_ordinaryIndependent','robustIndependent_vs_ordinaryIndependent']
def delta(a,i,j):m=metrics(a);return m[...,i,:]-m[...,j,:]
total=g.sum(axis=0);assert np.array_equal(total,np.array([p['counts']for p in d['pools']]).sum(axis=0))
rng=np.random.default_rng(41401);n=len(g);samples=[]
for k in range(0,10000,100):
 w=rng.multinomial(n,np.ones(n)/n,size=100);a=np.einsum('bi,ijk->bjk',w,g);samples.append(metrics(a))
bm=np.concatenate(samples);out={}
for label,(i,j)in zip(labels,pairs):
 q=delta(total,i,j);ci=np.percentile(bm[:,i,:]-bm[:,j,:],[2.5,97.5],axis=0);pools=[]
 for p in d['pools']:
  x=delta(np.array(p['counts']),i,j);good=x[0]>=0 and x[1]>=0 and x[2]>=0 and x[4]<=0
  pools.append(dict(outer=p['outer'],source=p['source'],strictRows=p['strictRows'],delta=x.tolist(),originalNonloss=bool(good)))
 gates=dict(word=bool(q[0]>=.05 and ci[0,0]>0),oov=bool(q[1]>=.25 and ci[0,1]>=0),allPools=all(p['originalNonloss']for p in pools))
 out[label]=dict(delta=q.tolist(),ci95=ci.T.tolist(),pools=pools,originalGates=gates,originalPass=all(gates.values()),poolPass=sum(p['originalNonloss']for p in pools))
a=out[labels[0]];b=out[labels[1]];c=out[labels[2]];e=out[labels[3]]
retention=c['delta'][0]>=0 and c['ci95'][0][0]>=-.10 and c['delta'][1]>=0 and c['ci95'][1][0]>=-.10
benefit=b['poolPass']>e['poolPass'] or(e['poolPass']==6 and c['ci95'][0][0]>0 and c['delta'][1]>=0 and c['delta'][2]>=0 and c['delta'][4]<=0)
gates=dict(vsRobustIndependent=a['originalPass'],vsOrdinaryIndependent=b['originalPass'],ordinaryJointRetention=bool(retention),robustBenefit=bool(benefit))
o=dict(scope='New root-disjoint T414 own-source teacher certificate. No T413 certificate roots in any new fit/cert. No external/official/outer.',metrics=['Word F1 %','Long raw OOV recall %','Short 1-3 recall %','Extra cuts','Missed cuts'],arms=['ordinary-independent','ordinary-joint','robust-independent','robust-joint'],pooled=metrics(total).tolist(),comparisons=out,gates=gates,passGate=all(gates.values()),rootCount=n,decoderChecks=d['decoderChecks'],tokenChecks=d['tokenChecks'],bootstrap=10000,seed=41401)
json.dump(o,open('certificate-aggregate.json','w'),indent=2);print(json.dumps(o,indent=2))
