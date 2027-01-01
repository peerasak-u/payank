import numpy as np,json,hashlib
from pathlib import Path
P=Path.cwd();d=P.parent/'payank-t131-corrected-qat-dropPairs/final/zeroBase-ep2'
m=P.parent/'payank-t122-active-distill/trusted-features-private.u32'
x=np.memmap(m,dtype='<u4',mode='r').reshape(-1,43);assert len(x)==324916 and hashlib.sha256(m.read_bytes()).hexdigest()=='c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5'
cfg=json.loads((d/'result.json').read_text());w=(d/'weights.bin').read_bytes();levels=np.frombuffer(w[:4],dtype='i1');packed=np.frombuffer(w[4:-1],dtype='u1');k=x[:,2:33]&((1<<18)-1);s=levels[(packed[k>>2]>>((k&3)*2))&3].sum(axis=1,dtype='i4');z=(s.astype('f8')*cfg['scale']+cfg['bias']).astype('f4')
y=x[:,0].astype('i4');margin=(z.astype('f8')-cfg['threshold'])*(2*y-1)
# Only already trusted, stable S/L agreement, margin sign reflects actual deployed threshold.
stable=x[:,0]==x[:,1];hard=(margin<=1.0)&stable
hard.astype('u1').tofile(P/'hard-mask-private.u8')
out=dict(scope='Frozen T131 cap winner train-only scores; hard iff trusted S/L stable agreement and signed calibrated score margin <=1.0, no evaluation consulted. Exact quantized integer sum with deployment Float32 rounding.',rows=len(x),stable=int(stable.sum()),rawWeightSha256=hashlib.sha256(w).hexdigest(),threshold=cfg['threshold'],hard=int(hard.sum()),hardPositive=int((hard&(y==1)).sum()),hardNegative=int((hard&(y==0)).sum()),misclassifiedStable=int(((margin<=0)&stable).sum()),marginCounts={str(t):int(((margin<=t)&stable).sum()) for t in [0,.25,.5,1,2]},hardMaskSha256=hashlib.sha256(hard.astype('u1').tobytes()).hexdigest(),multiplier=1.5,normalization=len(x)/(len(x)+.5*hard.sum()))
(P/'hard-mask-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
