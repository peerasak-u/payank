import numpy as np,json
out=[]
for k in range(3):
 m=np.memmap(f'../rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 y=np.fromfile(f'../T322-manual-short-prose/f{k}-hard.f32',dtype='<f4');assert np.array_equal(y[:len(m)],m[:,0])
 p=np.mean(y[:len(m)]);q=np.mean(y[len(m):])
 w=np.ones(len(y),dtype='<f4');w[len(m):]=np.where(y[len(m):]==1,p/q,(1-p)/(1-q))
 assert abs(w[len(m):].sum(dtype=np.float64)-len(y[len(m):]))<.01
 w.tofile(f'f{k}-weights.f32');out.append(dict(fold=k,baseCut=float(p),appendCut=float(q),cutWeight=float(p/q),joinWeight=float((1-p)/(1-q)),weightedAppendCutMass=float((w[len(m):]*y[len(m):]).sum()/len(y[len(m):]))))
open('weights-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
