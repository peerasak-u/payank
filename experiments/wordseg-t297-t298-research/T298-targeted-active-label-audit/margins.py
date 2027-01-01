import numpy as np,json
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P+'folds-private.u8',dtype=np.uint8);H=np.fromfile('half-private.u8',dtype=np.uint8)
Z=np.full(len(M),np.nan,dtype='<f4')
for k in range(3):
 for h in (0,1):
  ix=np.flatnonzero((F==k)&(H!=h));fit=np.flatnonzero((F==k)&(H==h))
  fm=np.memmap(f'fit{k}-{h}-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(fm,M[fit]) and not np.isfinite(Z[ix]).any()
  name=f'fit{k}-{h}-ep2';raw=np.fromfile(name+'.bin',dtype=np.uint8);assert len(raw)==65541
  levels=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
  for n in range(4):q[n::4]=(raw[4:-1]>>(n*2))&3
  cfg=json.load(open(name+'.json'));assert cfg['bits']==18
  f=M[ix,2:33]&((1<<18)-1);Z[ix]=levels[q[f]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
assert np.isfinite(Z).all();Z.tofile('margin-private.f32')
