import numpy as np,json,pathlib,hashlib
P=pathlib.Path.cwd();T=P.parent/'payank-t184-crossfit-distill';M=np.memmap('../payank-t170-social-budget/new-private.u32',dtype='<u4',mode='r').reshape(-1,43);fold=np.fromfile(T/'folds-private.u8',dtype=np.uint8);N=len(fold)
Y=np.asarray(M[:,0],np.float32);Z=np.full(N,np.nan)
recs=[]
for k in range(3):
 ix=np.flatnonzero(fold==k);raw=np.fromfile(T/f'fold{k}-ep2.bin',dtype=np.uint8);levels=raw[:4].view(np.int8).astype(np.int32)
 q=np.zeros(1<<18,dtype=np.uint8)
 for j in range(4):q[j::4]=(raw[4:-1]>>(j*2))&3
 cfg=json.load(open(T/f'fold{k}-ep2.json'));f=M[ix,2:33]&((1<<18)-1);v=levels[q[f]];Z[ix]=v.sum(axis=1)*cfg['scale']+cfg['bias']+.3
 recs.append({'fold':k,'scorePositions':len(ix),'trainPositions':N-len(ix),'weightSHA256':hashlib.sha256(raw.tobytes()).hexdigest(),'trainMatrixSHA256':hashlib.sha256((T/f'fold{k}-train-private.u32').read_bytes()).hexdigest()})
assert np.isfinite(Z).all()
p=(1/(1+np.exp(-np.clip(Z/2,-30,30)))).astype(np.float32)

assert hashlib.sha256(fold.tobytes()).hexdigest()==json.load(open(T/'fold-aggregate.json'))['foldSHA256']
assert recs==json.load(open(T/'target-aggregate.json'))['folds']
hashes={}
for w in [.2,.4,.6]:
 out=Y.copy();out[:N]=(1-w)*Y[:N]+w*p
 assert np.array_equal(out[N:],Y[N:])
 h=hashlib.sha256(out.tobytes()).hexdigest();hashes[str(w)]=h
 if w==.2:assert h==json.load(open(T/'target-aggregate.json'))['targetSHA256']
 else:out.tofile(f'mix{int(w*10)}-targets-private.f32')
pathlib.Path('target-aggregate.json').write_text(json.dumps({'targetHashes':hashes,'positions':len(Y),'prefixPositions':N,'folds':recs,'teacherAgreement':float(((p>.5)==(Y[:N]>.5)).mean())},indent=2)+'\n')
print(hashes)
