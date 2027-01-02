import numpy as np,json
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
r=json.load(open('../T301-active-label-audit/review-aggregate.json'));assert r['correctionCount']==114
q=json.load(open('corrections-private.json'));assert len(q)==r['correctionCount'] and len(set(i['index'] for i in q))==len(q)
agg=[]
for k in range(3):
 ix=np.flatnonzero(F!=k);base=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(base,M[ix])
 new=np.array(base);lookup={int(x):i for i,x in enumerate(ix)}
 n=0
 for c in q:
  j=c['index'];assert F[j]==c['fold'] and M[j,0]==c['old'] and c['new']!=c['old']
  if F[j]==k:assert j not in lookup;continue
  new[lookup[j],0]=c['new'];n+=1
 assert np.array_equal(base[:,1:],new[:,1:]) and int((base[:,0]!=new[:,0]).sum())==n
 new.tofile(f'corrected-f{k}-private.u32');np.array(new[:,0],dtype='<f4').tofile(f'corrected-f{k}-hard-private.f32');agg.append(dict(fold=k,positions=len(new),modifiedS=n,otherColsIdentical=True,outerExcluded=True))
open('prepare-aggregate.json','w').write(json.dumps(agg,indent=2)+'\n');print(agg)
