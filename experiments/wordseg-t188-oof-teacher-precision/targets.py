import numpy as np,json,pathlib,hashlib
P=pathlib.Path.cwd();T=P.parent/'payank-t184-crossfit-distill';M=np.memmap('../payank-t170-social-budget/new-private.u32',dtype='<u4',mode='r').reshape(-1,43);fold=np.fromfile(T/'folds-private.u8',dtype=np.uint8);N=len(fold)
Y=np.asarray(M[:,0],np.float32);Z=np.full(N,np.nan)
recs=[]
for k in range(3):
 ix=np.flatnonzero(fold==k);raw=np.fromfile(f'fold{k}-ep2.bin',dtype=np.uint8);levels=raw[:8].view(np.int8).astype(np.int32)
 q=raw[8:];assert len(q)==1<<18 and np.max(q)<8
 cfg=json.load(open(f'fold{k}-ep2.json'));f=M[ix,2:33]&((1<<18)-1);v=levels[q[f]];Z[ix]=v.sum(axis=1)*cfg['scale']+cfg['bias']+.3
 recs.append({'fold':k,'scorePositions':len(ix),'trainPositions':N-len(ix),'weightSHA256':hashlib.sha256(raw.tobytes()).hexdigest(),'trainMatrixSHA256':hashlib.sha256((T/f'fold{k}-train-private.u32').read_bytes()).hexdigest()})
assert np.isfinite(Z).all()
p=(1/(1+np.exp(-np.clip(Z/2,-30,30)))).astype(np.float32)
out=Y.copy();out[:N]=.8*Y[:N]+.2*p
assert np.array_equal(out[N:],Y[N:]);out.tofile('teacher3-targets-private.f32')
agg={'positions':len(Y),'oldPrefixPositions':N,'folds':recs,'teacherAgreement':float(((p>.5)==(Y[:N]>.5)).mean()),'targetSHA256':hashlib.sha256(out.tobytes()).hexdigest()}
pathlib.Path('target-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
