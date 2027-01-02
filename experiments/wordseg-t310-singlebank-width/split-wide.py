import numpy as np
M=np.memmap('trusted-wide-private.u32',mode='r',dtype='<u4').reshape(-1,43)
O=np.memmap('../rebuild/trusted-features-private.u32',mode='r',dtype='<u4').reshape(-1,43)
F=np.fromfile('../rebuild/folds-private.u8',dtype='u1')
assert np.array_equal(M[:,:2],O[:,:2])
assert np.array_equal(M[:,2:]&((1<<20)-1),O[:,2:])
for k in range(3):
 i=np.flatnonzero(F!=k)
 m=np.memmap(f'../rebuild/fold{k}-train-private.u32',mode='r',dtype='<u4').reshape(-1,43)
 assert np.array_equal(m,O[i])
 M[i].tofile(f'fold{k}-wide-train-private.u32')
