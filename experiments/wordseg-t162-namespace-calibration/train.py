import numpy as np,json,hashlib
from pathlib import Path
from scipy.optimize import minimize
P=Path(__file__).resolve().parent; W=P.parent
base=W/'payank-t131-corrected-qat-dropPairs/final/zeroSparse-ep2'
matrix=W/'payank-t122-active-distill/trusted-features-private.u32'
assert hashlib.sha256(matrix.read_bytes()).hexdigest()=='c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5'
cfg=json.loads((base/'result.json').read_text())
d=np.frombuffer((base/'weights.bin').read_bytes(), dtype=np.uint8)
lev=d[:4].view(np.int8)
q=((d[4:-1,None]>>np.array([0,2,4,6],dtype=np.uint8))&3).ravel()
m=np.memmap(matrix,mode='r',dtype=np.uint32).reshape(-1,43)
y=m[:,0].astype(np.float64); x=lev[q[m[:,2:33]&((1<<18)-1)]].astype(np.float64)*cfg['scale']
assert set(np.unique(y))=={0,1}
def objective(a):
 z=x@a+cfg['bias']
 loss=np.logaddexp(0,z)-y*z
 p=1/(1+np.exp(-np.clip(z,-50,50)))
 reg=.01*np.sum((a-1)**2)
 return np.mean(loss)+reg,(x.T@(p-y))/len(y)+.02*(a-1)
res=minimize(objective,np.ones(31),jac=True,bounds=[(.25,2)]*31,method='L-BFGS-B',options={'maxiter':100,'ftol':1e-12,'gtol':1e-8})
scale=np.rint(res.x*64).astype(int)
def stats(a):
 z=x@a+cfg['bias']
 return {'loss':float(np.mean(np.logaddexp(0,z)-y*z)), 'objective':float(objective(a)[0]),'accuracy':float(np.mean((z>cfg['threshold'])==y))}
out={'factorsQ6':scale.tolist(),'optimizerSuccess':bool(res.success),'message':str(res.message),'iterations':int(res.nit),'positions':len(y),'trainBaseline':stats(np.ones(31)),'trainCalibrated':stats(scale/64),'baseConfig':cfg}
(P/'training-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out))
