import numpy as np,json,hashlib,pathlib
P=pathlib.Path.cwd();W=P.parent
M=W/'payank-t170-social-budget/new-private.u32';C=W/'payank-t171-domain-distill/old-targets-private.f32'
m=np.memmap(M,dtype='<u4',mode='r').reshape(-1,43); t=np.fromfile(C,dtype='<f4'); y=m[:,0].astype(np.float64); n=357594
assert len(m)==len(t)==375138 and np.array_equal(t[n:],y[n:])
p=np.clip((t[:n].astype(np.float64)-.8*y[:n])/.2,0,1)
dis=(p>.5)!=(y[:n]>.5)
scale=1-np.abs(2*p-1)
out=t.copy();out[np.flatnonzero(dis)]=(y[:n][dis]+(t[:n][dis]-y[:n][dis])*scale[dis]).astype(np.float32)
assert np.array_equal(out[n:],t[n:]) and np.all(np.abs(out-y)<=np.abs(t-y)+1e-7)
out.tofile('discount-targets-private.f32')
def sha(path):return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()
agg={'matrixSHA256':sha(M),'controlSHA256':sha(C),'treatmentSHA256':sha('discount-targets-private.f32'),'positions':len(t),'prefixPositions':n,'conflictPositions':int(dis.sum()),'changedPositions':int((out!=t).sum()),'meanConflictMix':float(.2*scale[dis].mean()),'meanOriginalConflictDistance':float(np.abs(t[:n][dis]-y[:n][dis]).mean()),'meanTreatmentConflictDistance':float(np.abs(out[:n][dis]-y[:n][dis]).mean())}
pathlib.Path('target-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
