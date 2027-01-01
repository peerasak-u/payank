import os,numpy as np,pathlib,json
P=pathlib.Path(__file__).resolve().parent;C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE']);T=pathlib.Path(os.environ['T37_WORKDIR'])
x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(T/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);assert np.array_equal(x[:,:2],t[:,:2]);score=t[:,2].copy().view('<f4');near=np.zeros(1<<20,np.float64)
for j in range(0,len(x),16384):
 f=x[j:j+16384,3:44].ravel();p=1/(1+np.exp(-score[j:j+16384]));near+=np.bincount(f,weights=np.repeat((4*p*(1-p)).astype(float),41),minlength=len(near))
near.astype('<f4').tofile(P/'importance-private.f32')
