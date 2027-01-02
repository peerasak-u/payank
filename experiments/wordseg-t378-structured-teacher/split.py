import numpy as np,json,hashlib
P='../rebuild/';M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
RF=np.asarray(json.load(open(P+'row-folds-private.json')));RN=np.asarray(json.load(open(P+'row-counts-private.json')));roots=json.load(open(P+'group-roots-private.json'))
H=np.asarray([hashlib.sha256(('T378-half:'+str(r)).encode()).digest()[0]&1 for r in roots],dtype=np.uint8)
assert np.array_equal(np.repeat(RF,RN),F)
HH=np.repeat(H,RN);groups={};out=[]
for r,k,h in zip(roots,RF,H):assert groups.setdefault(r,(k,h))==(k,h)
for k in range(3):
 for h in (0,1):
  i=np.flatnonzero((F==k)&(HH==h));mat=M[i];mat.tofile(f'fit-f{k}-h{h}-private.u32');mat[:,0].astype('<f4').tofile(f'hard-f{k}-h{h}-private.f32')
  out.append({'fold':k,'half':h,'rows':int(((RF==k)&(H==h)).sum()),'positions':len(i),'groups':sum(q==(k,h)for q in groups.values())})
open('row-halves-private.json','w').write(json.dumps(H.tolist()))
open('split-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
