import json,numpy as np
from pathlib import Path
p=Path('../T446-capacity-ceiling')
x=json.load(open(p/'rows-private.json'));assert len(x)==1821 and len(set(r['root']for r in x))==1610
R=json.load(open('../rebuild/group-roots-private.json'));F=json.load(open('../rebuild/row-folds-private.json'));N=json.load(open('../rebuild/row-counts-private.json'))
old=[]
for d in ['T429-literal-view-consistency-design','T440-signature-density-design']:
 m=json.load(open('../'+d+'/membership-private.json'));old+=m['diagnostic']
for d in ['T413-bmes-teacher','T414-robust-bmes-teacher','T415-short-anchor-posterior','T416-block-router-teacher','T417-consistent-structured-distill-design']:
 c=json.load(open('../'+d+'/cert-split-private.json'));old += [i for j in c for i in j['cert']]
assert not set(R[i]for i in old)&set(r['root']for r in x)
sel={r['i']for r in x};t440=json.load(open('../T440-signature-density-design/membership-private.json'))['fit'];assert sel<=set(t440)
m=np.memmap('../T440-signature-density-design/fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
marks=np.fromfile('../T440-signature-density-design/fit-mark-private.u8',dtype='u1')
orig=np.memmap('../rebuild/trusted-features-private.u32',mode='r',dtype='<u4').reshape(-1,43)
offset=np.cumsum([0]+N)
pos=0; chunks=[]; ms=[]
for i in t440:
 n=N[i];a=m[pos:pos+n];b=orig[offset[i]:offset[i+1]];assert np.array_equal(a,b)
 if i in sel:chunks.append(np.asarray(a).copy());ms.append(marks[pos:pos+n].copy())
 pos+=n
assert pos==len(m)==len(marks)==68279
z=np.concatenate(chunks);mark=np.concatenate(ms)
assert len(z)==55243 and len(mark)==len(z)
y=z[:,0].astype(np.float32);w=(1+.5*mark).astype(np.float64)
stat=[]
for bit in [0,1]:
 mask=y==bit;mass=w[mask].sum();n=mask.sum();w[mask]*=n/mass;stat.append({'class':bit,'n':int(n),'rawMass':float(mass),'weightSum':float(w[mask].sum())})
z.tofile('fit-matrix-private.u32');y.tofile('fit-hard-private.f32');w.astype('<f4').tofile('fit-weight-private.f32')
json.dump({'scope':'exact T446 eligible historic FIT only','rows':len(x),'roots':len(set(r['root']for r in x)),'hardPositions':len(z),'classes':stat,'exactOriginalMatrixAndMarks':True,'excludedOldCertRoots':True},open('readiness-aggregate.json','x'),indent=2)
