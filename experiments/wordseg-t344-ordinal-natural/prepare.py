import numpy as np,json
out=[]
for k in range(3):
 old=np.memmap(f'../rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 s,l=old[:,:2].mean(axis=0)
 assert np.all(old[:,1]<=old[:,0]) and 0<l<s<1
 margin=float(np.log(s/(1-s))-np.log(l/(1-l)))
 for a in ['new','repeat']:
  m=np.memmap(f'../T338-natural-train-extended/{a}-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
  assert len(m)==len(old)+34639 and np.array_equal(m[:len(old)],old) and np.array_equal(m[len(old):,0],m[len(old):,1])
  assert len(np.memmap(f'../T341-combined-natural-nested/f{k}-soft.f32',dtype='<f4',mode='r'))==len(m)
 out.append(dict(fold=k,oldN=len(old),S=float(s),L=float(l),margin=margin))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
for r in out:print(r)
