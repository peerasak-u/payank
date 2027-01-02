import numpy as np, json, pathlib
M=np.memmap('../rebuild/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile('../rebuild/folds-private.u8',dtype=np.uint8)
out=[]
for k in (0,1,2):
 A=np.memmap(f'../T278-nested-distill-oof/inner{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 Y=np.fromfile(f'../T308-selective-routing/fit{k}-hard-private.f32',dtype='<f4')
 assert np.array_equal(A,M[F==k]) and np.array_equal(Y,A[:,0])
 out.append({'fitFold':k,'inputPositions':len(A),'rowsAndHardSExactSingleFold':True})
pathlib.Path('input-audit-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
