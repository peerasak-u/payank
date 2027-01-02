import numpy as np,json,pathlib
P=pathlib.Path('../rebuild');M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P/'folds-private.u8',dtype=np.uint8);A=np.memmap('abstract20-private.u32',dtype='<u4',mode='r').reshape(-1,20)
assert len(M)==len(F)==len(A)==324916;assert A.max()<1<<20
out=[]
for k in (0,1,2):
 ix=np.flatnonzero(F!=k);B=np.memmap(P/f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(B,M[ix])
 Y=np.fromfile(f'../T274-width-oof/train{k}-hard.f32',dtype='<f4');assert np.array_equal(Y,B[:,0])
 add=np.concatenate([B[:,:33],A[ix]],axis=1);assert add.shape==(len(ix),53) and np.array_equal(add[:,:33],B[:,:33])
 rep=np.array(B);rep[:,23:33]=A[ix,:10];assert np.array_equal(rep[:,:23],B[:,:23]) and np.array_equal(rep[:,33:],B[:,33:])
 add.astype('<u4').tofile(f'add-f{k}-private.u32');rep.astype('<u4').tofile(f'replace-f{k}-private.u32')
 out.append(dict(fold=k,positions=len(ix),addActive=51,replaceActive=31,exactOriginalLabelsAndComplement=True))
pathlib.Path('split-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
