from pathlib import Path
import numpy as np,hashlib,json
p=Path('.');cfg=json.loads((p/'freeze-config.json').read_text())
x=Path('../payank-t114-granularity-ablation/trusted-features-private.u32')
t=Path('../payank-t124-feature-ablation/dropPairs-ep8-float-private.f32')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert digest(x)==cfg['matrixSHA256'] and digest(t)==cfg['teacherSHA256']
r=np.memmap(x,dtype='<u4',mode='r').reshape(-1,43);w=np.fromfile(t,dtype='<f4')
assert len(r)==291820 and len(w)==(1<<18)+1 and np.all(r[:,:2]<=1)
z=np.full(len(r),w[-1],dtype=np.float32)
for j in range(31):z+=w[r[:,j+2]&((1<<18)-1)]
s=1/(1+np.exp(-np.clip(z/2,-15,15)))
y=(.75*r[:,0]+.25*s).astype('<f4')
assert np.all(np.isfinite(y)) and np.all((y>=0)&(y<=1)) and np.all((y>.5)==(r[:,0]==1))
out=p/'soft-targets-private.f32';y.tofile(out)
agg={'positions':len(r),'targetSha256':digest(out),'teacherBias':float(w[-1]),'teacherLogitMin':float(z.min()),'teacherLogitMax':float(z.max()),'teacherDisagreeSign':int(np.sum((z>0)!=r[:,0])),'meanHardTarget':float(r[:,0].mean()),'meanBlendedTarget':float(y.mean()),'meanAbsSoftChange':float(np.mean(abs(y-r[:,0]))),'scope':'only frozen v11 trusted train positions; no eval/held data; within each row float32 sum in training feature order'}
(p/'targets-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
