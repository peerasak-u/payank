import numpy as np,pathlib,json,os
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));T=pathlib.Path(os.environ['T37_WORKDIR'])
a=np.memmap(T/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);b=np.memmap(P/'delta-private.bin',dtype='<u4',mode='r').reshape(-1,3);assert np.array_equal(a[:,:2],b[:,:2]);s=a[:,2].copy().view('<f4');delta=b[:,2].copy().view('<f4')
cfg=json.load(open(R/'arena-t25-nodict-contrast/package/result.json'));bc=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));p=1/(1+np.exp(-s));wt=.05+4*p*(1-p)
for name,correction in [('folded',delta),('noexpert',0.)]:
 target=(s+cfg['threshold']-bc['bias']-correction)/bc['scale'];np.column_stack([target,wt]).astype('<f4').tofile(P/(name+'-private.f32'))
print('aligned',len(a))
