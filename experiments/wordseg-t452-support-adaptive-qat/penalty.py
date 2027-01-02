import numpy as np,hashlib,collections,json
B=1<<20
r=np.fromfile('../T451-root-support-weights/root-support-private.u32',dtype='<u4')
o=np.fromfile('../T451-root-support-weights/occurrence-private.u32',dtype='<u4')
s=np.fromfile('../T451-root-support-weights/slot-private.u8',dtype='u1')
assert len(r)==len(o)==len(s)==B and np.array_equal(r>0,o>0)
touch=r>0;rare=touch&(r<=2);frac=float(rare.sum()/touch.sum())
d=np.full(B,.06,dtype='<f4');R=d.copy();R[rare]=np.float32(.12);U=d.copy();U[touch]=np.float32(.06*(1+frac))
F=d.copy();selected=np.zeros(B,dtype=bool)
def rank(i):return hashlib.sha256(f'T452:frequency-control:{i}'.encode()).digest()
for z in range(32):
 idx=np.flatnonzero(touch&(s==z));n=int(rare[idx].sum())
 # original bucket index stable hash used for exact frozen tie
 v=sorted(idx.tolist(),key=lambda i:(int(o[i]),rank(i)))[:n]
 selected[v]=True;assert int(selected[idx].sum())==n
F[selected]=np.float32(.12)
assert int(selected.sum())==int(rare.sum())
a={k:v for k,v in [('D',d),('R',R),('F',F),('U',U)]}
sums={k:float(v[touch].astype('f8').sum())for k,v in a.items()}
assert abs(sums['F']-sums['R'])<1e-6 and abs(sums['U']-sums['R'])/sums['R']<1e-6
out={'touched':int(touch.sum()),'rare':int(rare.sum()),'rareFraction':frac,'R_FOverlap':int((rare&selected).sum()),'R_FDistinctEach':int((rare&~selected).sum()),'mass':sums,'massRelativeError':abs(sums['U']-sums['R'])/sums['R'],'Uconstant':float(U[touch][0]),'exactMatchedSlotCounts':True}
for k,v in a.items():v.tofile(f'{k}-penalty-private.f32')
json.dump(out,open('penalty-aggregate.json','x'),indent=2);print(out)
