import json,numpy as np
D=json.load(open('certificate-counts-private.json'));g=np.array(D['groups'],dtype=np.int64)
def metrics(a):return np.stack([200*a[...,0]/(a[...,1]+a[...,2]),100*a[...,3]/a[...,4],100*a[...,5]/a[...,6],a[...,7],a[...,8]],axis=-1)
def good(q):return bool(q[0]>=0 and q[1]>=0 and q[2]>=0 and q[4]<=0)
comparisons=[(1,0),(2,0),(3,0),(3,1),(3,2)];names=['J−I','F−I','R−I','R−J','R−F'];total=g.sum(axis=0);pools=[]
for p in D['pools']:
 m=metrics(np.array(p['counts']));delta=np.stack([m[a]-m[b] for a,b in comparisons]);pools.append({'outer':p['outer'],'source':p['source'],'strictRows':p['strictRows'],'scores':m.tolist(),'delta':delta.tolist(),'JpassVsI':good(delta[0]),'FpassVsI':good(delta[1]),'RpassVsI':good(delta[2])})
assert np.array_equal(total,np.array([p['counts'] for p in D['pools']]).sum(axis=0));rng=np.random.default_rng(41601);n=len(g);samples=[]
for k in range(0,10000,100):
 w=rng.multinomial(n,np.ones(n)/n,size=100);m=metrics(np.einsum('bi,ijk->bjk',w,g));samples.append(np.stack([m[:,a]-m[:,b] for a,b in comparisons],axis=1))
ci=np.percentile(np.concatenate(samples),[2.5,97.5],axis=0);m=metrics(total);q=np.stack([m[a]-m[b] for a,b in comparisons]);counts={k:sum(p[k+'passVsI'] for p in pools) for k in ['J','F','R']}
def benefit(k,ix):return bool(counts['R']>counts[k] if counts[k]<6 else counts['R']==6 and ci[0,ix,0]>0 and q[ix,1]>=0 and q[ix,2]>=0 and q[ix,4]<=0)
gates={'word':bool(q[2,0]>=.05 and ci[0,2,0]>0),'oov':bool(q[2,1]>=.25 and ci[0,2,1]>=0),'allPools':counts['R']==6,'wordRetentionJ':bool(q[3,0]>=0 and ci[0,3,0]>=-.1),'oovRetentionJ':bool(q[3,1]>=0 and ci[0,3,1]>=-.1),'wordRetentionF':bool(q[4,0]>=0 and ci[0,4,0]>=-.1),'oovRetentionF':bool(q[4,1]>=0 and ci[0,4,1]>=-.1),'safetyBenefitJ':benefit('J',3),'safetyBenefitF':benefit('F',4),'pointwiseParity':all(D[k] for k in ['wholeBlockParity','zeroFixedChanges','exactAbstain'])}
out={'scope':'Fresh unseen-root source-only teacher certificate; no runtime model, student or official','metrics':['Word F1 %','Long raw OOV recall %','Short 1-3 recall %','Extra cuts','Missed cuts'],'arms':['I','J','F','R'],'pooled':m.tolist(),'comparisons':names,'delta':q.tolist(),'ci95':ci.transpose(1,2,0).tolist(),'pools':pools,'gates':gates,'passGate':all(gates.values()),'rootCount':n,'blocks':D['blocks'],'selected':D['selected'],'tokenChecks':D['tokenChecks'],'abstentions':D['abstentions'],'poolsPassVsI':counts,'bootstrap':10000,'seed':41601}
json.dump(out,open('certificate-aggregate.json','x'),indent=2);print(json.dumps(out,indent=2))
