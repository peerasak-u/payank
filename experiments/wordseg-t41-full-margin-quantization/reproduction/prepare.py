import numpy as np,pathlib,json,os
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));T=pathlib.Path(os.environ['T37_WORKDIR']);C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE'])
a=np.memmap(T/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);b=np.memmap(P/'delta-private.bin',dtype='<u4',mode='r').reshape(-1,3);x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);assert np.array_equal(a[:,:2],b[:,:2])and np.array_equal(a[:,:2],x[:,:2]);s=a[:,2].copy().view('<f4');delta=b[:,2].copy().view('<f4')
cfg=json.load(open(R/'arena-t25-nodict-contrast/package/result.json'));bc=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));target=(s+cfg['threshold']-bc['bias']-delta)/bc['scale']
p=1/(1+np.exp(-s));strength=4*p*(1-p);wt=np.memmap(T/'target-private.bin',dtype='<f4',mode='r').reshape(-1,2)[:,1];gold=x[:,2].astype(np.float32)
np.column_stack([target,.05+strength]).astype('<f4').tofile(P/'teacher-unweighted-private.f32')
np.column_stack([target,(.05+strength)*np.minimum(wt,4)]).astype('<f4').tofile(P/'teacher-source-private.f32')
# Mild gold correction on the actual full margin, bias only from train; labels from original hard pool.
rows=[json.loads(l)for l in open(R/'quality-t23-refine/train.jsonl')];review=np.array([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in rows]);alpha=np.where(review[x[:,0]],.75,.2).astype(np.float32)
mixed=target+alpha*(gold-p)/bc['scale']
np.column_stack([mixed,(.05+strength)*np.minimum(wt,4)]).astype('<f4').tofile(P/'mixed-source-private.f32')
print('aligned',len(x),'corr range',float(np.min(mixed-target)),float(np.max(mixed-target)))
