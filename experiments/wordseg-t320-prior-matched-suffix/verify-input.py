import numpy as np,json,pathlib
src=pathlib.Path('../T316-heterogeneous-silver');agg=[]
for k in range(3):
 B=np.memmap(f'../rebuild/fold{k}-train-private.u32',mode='r',dtype='<u4').reshape(-1,43)
 H=np.fromfile(f'../T274-width-oof/train{k}-hard.f32',dtype='<f4')
 A=[np.memmap(src/f'{a}-f{k}-private.u32',mode='r',dtype='<u4').reshape(-1,43) for a in ['new','repeat']]
 S=np.fromfile(src/f'f{k}-hard.f32',dtype='<f4')
 assert len(B)==len(H) and np.array_equal(H,B[:,0]);assert all(len(a)==len(B)+5000 and np.array_equal(a[:len(B)],B) for a in A)
 assert np.array_equal(S[:len(B)],H) and len(S)==len(B)+5000
 n,r=[a[len(B):] for a in A];assert np.array_equal(n[:,:2],r[:,:2]) and np.array_equal(S[len(B):],n[:,0]);assert np.all(n[:,1]<=n[:,0]) and np.all(n[:,1]==0)
 assert int(n[:,0].sum())==2500
 agg.append({'fold':k,'basePositions':len(B),'suffixPositions':len(n),'cuts':2500,'joins':2500,'basePrefixExact':True,'matchedSLExact':True,'hardLabelsExact':True})
open('input-aggregate.json','w').write(json.dumps(agg,indent=2)+'\n');print(agg)
