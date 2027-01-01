import numpy as np,json,hashlib
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P+'folds-private.u8',dtype=np.uint8);rf=np.array(json.load(open(P+'row-folds-private.json')))
R=json.load(open(P+'group-roots-private.json'));N=json.load(open(P+'row-counts-private.json'))
rowHalf=np.array([int(hashlib.sha256(('T298:'+str(g)).encode()).hexdigest()[:8],16)%2 for g in R],dtype=np.uint8);H=np.repeat(rowHalf,N)
assert np.array_equal(np.repeat(rf,N),F) and len(M)==len(H)==len(F)
H.tofile('half-private.u8');out=[]
for k in range(3):
 for h in (0,1):
  ix=np.flatnonzero((F==k)&(H==h));M[ix].tofile(f'fit{k}-{h}-private.u32')
  out.append({'fold':k,'half':h,'positions':len(ix),'roots':len(set(g for i,g in enumerate(R) if rf[i]==k and rowHalf[i]==h))})
open('split-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
